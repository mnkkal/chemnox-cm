export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  role_id?: number;
  permissions?: string[];
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  status: boolean;
  territory?: string | null;
  role_id: number;
  role_name?: string;
  manager_id?: number | null;
  manager_name?: string | null;
  image_url?: string | null;
  created_at?: string;
};

export type Role = {
  id: number;
  name: string;
  description?: string | null;
  permission_type: 'all' | 'custom';
  permissions?: string[];
  users_count?: number;
};

export type AclPermissionItem = {
  key: string;
  name: string;
};

export type AclPermissionGroup = {
  key: string;
  name: string;
  children: AclPermissionItem[];
};

export type AttendanceStatus = {
  has_started: boolean;
  status: 'not_started' | 'active' | 'paused' | 'completed' | string;
  started_at?: string;
  total_break_minutes?: number;
  total_hours?: number | string;
  attendance_id?: number;
  current_location?: {
    lat: number;
    lng: number;
    tracked_at: string;
    is_fake: boolean;
  } | null;
};

export type Task = {
  id: number;
  title: string;
  description?: string | null;
  category: string;
  priority: string;
  status: 'pending' | 'in_progress' | 'completed' | string;
  deadline?: string | null;
  assigned_by?: string | null;
  assigned_to?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  proof_image?: string | null;
  proof_notes?: string | null;
  proof_submitted_at?: string | null;
  created_at?: string;
};

export type Shop = {
  id: number;
  name: string;
  mobile?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  gps_address?: string | null;
};

export type Order = {
  id: number;
  increment_id?: string | null;
  status: string;
  status_label?: string;
  grand_total: number;
  items_count?: number;
  created_at?: string;
  customer_first_name?: string;
  customer_email?: string;
  shop_id?: number | null;
};

export type Product = {
  id: number;
  name: string;
  sku: string;
  price?: number | string | null;
  image?: string | null;
  stock?: number;
  description?: string | null;
};

/** A product as returned by the website's public `/api/products` endpoint. */
export type StoreProduct = {
  id: number;
  sku: string;
  name: string;
  base_image?: {
    small_image_url?: string;
    medium_image_url?: string;
    large_image_url?: string;
    original_image_url?: string;
  } | null;
  is_new: boolean;
  on_sale: boolean;
  is_saleable: boolean;
  /** Already formatted with the currency symbol, e.g. "₹500.00". */
  min_price: string;
};

export type StoreProductPage = {
  data: StoreProduct[];
  meta: { current_page: number; last_page: number; total: number };
};

/** A category from the website's public `/api/categories` endpoint. The root has no parent. */
export type StoreCategory = {
  id: number;
  name: string;
  parent_id: number | null;
};

export type ShopVisit = {
  id: number;
  shop_id: number;
  check_in_time: string;
  check_out_time?: string | null;
};

export type PaymentRecord = {
  id: number;
  shop_id: number;
  shop_name?: string | null;
  order_id?: number | null;
  amount: number;
  mode: string;
  date: string;
  reference_no?: string | null;
};

export type Expense = {
  id: number;
  category: string;
  amount: number | string;
  description?: string | null;
  expense_date: string;
  status: string;
  bill_image?: string | null;
  rejection_reason?: string | null;
};

export type GtinLookup = {
  found: boolean;
  gtin?: string;
  type?: string;
  message?: string;
  product?: Partial<Product> & {
    brand?: string | null;
  };
};

export type ProductBatch = {
  id: number;
  batch_code: string;
  product_name?: string;
  product_sku?: string;
  manufacturer_date?: string | null;
  expiry_date?: string | null;
  mrp?: number | null;
  quantity?: number;
  status?: string;
};

export type ProductDemo = {
  id?: number;
  product_id?: number | null;
  product_name?: string;
  shop_id?: number | null;
  shop_name?: string;
  farmer_name?: string;
  demo_date: string;
  notes?: string;
  outcome?: 'successful' | 'unsuccessful' | 'partial' | '';
  proof_image?: string | null;
  status?: string;
  created_at?: string;
};

export type Payment = {
  id: number;
  order_id: number;
  shop_id: number;
  amount: number;
  payment_mode: string;
  reference_no?: string;
  payment_date: string;
  notes?: string;
};

export type Visit = {
  id: number;
  shop_id: number;
  user_id: number;
  check_in_time: string;
  check_out_time?: string | null;
  duration_minutes?: number;
  notes?: string;
};
