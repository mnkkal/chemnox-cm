import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../store/authStore';
import type { AttendanceStatus, Expense, GtinLookup, Order, Product, PaymentRecord, ProductBatch, Shop, ShopVisit, StoreCategory, StoreProductPage, Task, User } from '../types';

export type ApiErrorPayload = {
  message?: string;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  status: number;
  payload?: ApiErrorPayload;

  constructor(status: number, payload?: ApiErrorPayload) {
    super(payload?.message ?? `Request failed with status ${status}`);
    this.status = status;
    this.payload = payload;
  }
}

function normalizeBaseUrl(value: string) {
  let normalized = value.trim().replace(/\/$/, '');

  if (normalized.endsWith('/api/v1')) {
    normalized = normalized.slice(0, -'/api/v1'.length);
  }

  return normalized;
}

function buildUrl(path: string) {
  const baseUrl = normalizeBaseUrl(useAuthStore.getState().apiBaseUrl);
  return `${baseUrl}/api/v1${path}`;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (!(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(buildUrl(path), { ...init, headers });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    if (response.status === 401) {
      await useAuthStore.getState().signOut();
    }

    throw new ApiError(response.status, data ?? undefined);
  }

  return data as T;
}

const SKU_PATTERN = /^[a-z]{2,5}-\d+$/i;

function normalizePath(value: string) {
  const cleaned = value.trim().replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '/api/v1/products';
}

const PRODUCTS_PATH = normalizePath(process.env.EXPO_PUBLIC_PRODUCTS_PATH || '/api/v1/products');

/**
 * Products from the website's public catalog API. It lives outside `/api/v1`
 * and needs no login, so the employee token is deliberately not sent.
 */
async function storeProducts({ page, search, categoryId, signal }: {
  page: number;
  search: string;
  categoryId?: number | null;
  signal?: AbortSignal;
}): Promise<StoreProductPage> {
  const params = [`page=${page}`, 'limit=12', 'sort=name-asc'];

  if (search) {
    // The website's `query` only matches names, so product codes use the SKU filter.
    params.push(`${SKU_PATTERN.test(search) ? 'sku' : 'query'}=${encodeURIComponent(search)}`);
  }

  if (categoryId) params.push(`category_id=${categoryId}`);

  return storeRequest<StoreProductPage>(`${PRODUCTS_PATH}?${params.join('&')}`, signal, { rawPath: true });
}

async function storeRequest<T>(path: string, signal?: AbortSignal, options?: { rawPath?: boolean }): Promise<T> {
  // Lets a local build show the live catalog while signing in to a local backend.
  const baseUrl = normalizeBaseUrl(process.env.EXPO_PUBLIC_STORE_API_URL || useAuthStore.getState().apiBaseUrl);
  const url = options?.rawPath ? `${baseUrl}${path}` : `${baseUrl}/api${path}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal,
  });

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return response.json();
}

function mimeTypeFromUri(uri: string): string {
  const ext = uri.split('.').pop()?.toLowerCase() ?? '';
  const mimeMap: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  return mimeMap[ext] || 'image/jpeg';
}

export async function pickImage(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Gallery permission is required');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.5,
    base64: true,
  });

  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  const mime = mimeTypeFromUri(asset.uri);
  return `data:${mime};base64,${asset.base64}`;
}

export async function takePhoto(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Camera permission is required');
  }

  const result = await ImagePicker.launchCameraAsync({
    quality: 0.5,
    base64: true,
  });

  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  const mime = mimeTypeFromUri(asset.uri);
  return `data:${mime};base64,${asset.base64}`;
}

export const api = {
  me: () => apiRequest<User>('/auth/me'),

  attendanceStatus: () => apiRequest<AttendanceStatus>('/attendance/status'),
  startAttendance: (body: { latitude: number; longitude: number; accuracy?: number }) =>
    apiRequest<{ success: boolean; attendance_id: number }>('/attendance/start', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  endAttendance: (body: { latitude: number; longitude: number; accuracy?: number }) =>
    apiRequest<{ success: boolean; total_hours: number }>('/attendance/end', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  trackLocation: (body: { latitude: number; longitude: number; accuracy?: number }) =>
    apiRequest<{ success: boolean }>('/attendance/track', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  tasks: () => apiRequest<{ tasks: Task[] }>('/tasks'),
  updateTaskStatus: (id: number, body: { status: string; proof_notes?: string; proof_image?: string; latitude?: number; longitude?: number }) =>
    apiRequest<{ success: boolean; status: string }>(`/tasks/${id}/status`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  shops: () => apiRequest<{ shops: Shop[] }>('/shops'),
  createShop: (body: Partial<Shop>) => apiRequest<{ success: boolean; shop_id: number }>('/shops', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  visits: () => apiRequest<{ visits: ShopVisit[] }>('/visits'),
  checkIn: (body: { shop_id: number; latitude: number; longitude: number }) =>
    apiRequest<{ success: boolean; visit_id: number }>('/visits/checkin', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  checkOut: (body: { visit_id: number; latitude: number; longitude: number; notes?: string }) =>
    apiRequest<{ success: boolean; duration_minutes: number }>('/visits/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  orders: () => apiRequest<{ orders: Order[] }>('/orders'),
  createOrder: (body: {
    customer_email: string;
    customer_name: string;
    customer_mobile?: string;
    shop_id?: number;
    payment_mode?: string;
    notes?: string;
    items: Array<{ product_id: number; qty: number; price: number }>;
  }) => apiRequest<{ success: boolean; order_id: number; increment_id?: string }>('/orders', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  payments: () => apiRequest<{ payments: PaymentRecord[] }>('/payments'),
  createPayment: (body: { order_id?: number; shop_id: number; amount: number; payment_mode: string; reference_no?: string; payment_date: string; notes?: string }) =>
    apiRequest<{ success: boolean; payment_id: number }>('/payments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  ledger: (shopId: number) => apiRequest<{ payments: Array<{ id: number; amount: number; mode: string; date: string; reference_no?: string; order_id: number }>; total_paid: number }>(`/payments/ledger/${shopId}`),

  expenses: () => apiRequest<{ expenses: Expense[] }>('/expenses'),
  createExpense: (body: { category: string; amount: number; description?: string; bill_image?: string; expense_date: string }) =>
    apiRequest<{ success: boolean; expense_id: number }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  storeProducts,
  storeCategories: ({ signal }: { signal?: AbortSignal }) => storeRequest<{ data: StoreCategory[] }>('/categories?limit=50', signal),
  products: () => apiRequest<{ products: Product[]; total: number; page: number }>('/products'),
  productsPage: (page = 1, perPage = 50, signal?: AbortSignal) =>
    apiRequest<{ products: Product[]; total: number; page: number }>(`/products?page=${page}&per_page=${perPage}`, { signal }),
  searchProducts: (query: string, signal?: AbortSignal) =>
    apiRequest<{ products: Product[] }>(`/products/search?q=${encodeURIComponent(query)}`, { signal }),

  orderDetail: (id: number) => apiRequest<{ order: any }>(`/orders/${id}`),
  updateOrder: (id: number, body: any) =>
    apiRequest<{ success: boolean; order_id: number; increment_id?: string }>(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  lookupGtin: (code: string) => apiRequest<GtinLookup>(`/gtin/${encodeURIComponent(code)}`),
  batchDetails: (productId: number) => apiRequest<{ batches: ProductBatch[] }>(`/products/${productId}/batches`),

  createProductDemo: (body: {
    product_id?: number;
    shop_id?: number;
    farmer_name?: string;
    demo_date: string;
    notes?: string;
    outcome?: string;
    proof_image?: string;
  }) => apiRequest<{ success: boolean; id: number }>('/product-demos', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  createTask: (body: { title: string; description?: string; category?: string; priority?: string; deadline?: string }) =>
    apiRequest<{ success: boolean; id: number }>('/tasks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateTask: (id: number, body: { title?: string; description?: string; category?: string; priority?: string; deadline?: string }) =>
    apiRequest<{ success: boolean; id: number }>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  attendanceBreakStart: () => apiRequest<{ success: boolean }>('/attendance/break/start', { method: 'POST' }),
  attendanceBreakEnd: () => apiRequest<{ success: boolean; break_minutes: number }>('/attendance/break/end', { method: 'POST' }),
  attendanceHistory: () => apiRequest<{ records: any[] }>('/attendance/history'),

  customerSearch: (query: string) => apiRequest<{ customers: Array<{ id: number; name: string; email: string; mobile?: string }> }>(`/customers/search?q=${encodeURIComponent(query)}`),

  fieldOfficerLocations: () => apiRequest<{ officers: Array<{ id: number; name: string; latitude: number; longitude: number; tracked_at: string; status: string }> }>('/field-officers/locations'),

  sync: (operations: unknown[]) => apiRequest<{ results: unknown[] }>('/sync', {
    method: 'POST',
    body: JSON.stringify({ operations }),
  }),

  // User Management & Team Directory
  users: (search?: string) => apiRequest<{ users: import('../types').AdminUser[] }>(`/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createUser: (body: { name: string; email: string; password: string; role_id: number; status?: boolean; territory?: string; manager_id?: number }) =>
    apiRequest<{ success: boolean; user_id: number; message: string }>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateUser: (id: number, body: { name: string; email: string; password?: string; role_id: number; status?: boolean; territory?: string; manager_id?: number }) =>
    apiRequest<{ success: boolean; message: string }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteUser: (id: number) =>
    apiRequest<{ success: boolean; message: string }>(`/users/${id}`, {
      method: 'DELETE',
    }),

  // Role & Permission Management
  roles: () => apiRequest<{ roles: import('../types').Role[] }>('/roles'),
  rolePermissions: () => apiRequest<{ permissions: import('../types').AclPermissionGroup[] }>('/roles/permissions'),
  createRole: (body: { name: string; description?: string; permission_type: 'all' | 'custom'; permissions?: string[] }) =>
    apiRequest<{ success: boolean; role_id: number; message: string }>('/roles', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateRole: (id: number, body: { name: string; description?: string; permission_type: 'all' | 'custom'; permissions?: string[] }) =>
    apiRequest<{ success: boolean; message: string }>(`/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteRole: (id: number) =>
    apiRequest<{ success: boolean; message: string }>(`/roles/${id}`, {
      method: 'DELETE',
    }),
};
