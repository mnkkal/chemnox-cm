<?php

namespace Webkul\MobileApi\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Webkul\User\Models\Role;

class RoleManagementController extends Controller
{
    /**
     * Display a listing of the roles.
     */
    public function index(Request $request): JsonResponse
    {
        $roles = Role::withCount('admins')->get()->map(function ($role) {
            return [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'permission_type' => $role->permission_type,
                'permissions' => $role->permissions ?? [],
                'users_count' => $role->admins_count,
            ];
        });

        return response()->json(['roles' => $roles]);
    }

    /**
     * Return simplified field force permissions subset for mobile assignment.
     */
    public function permissions(): JsonResponse
    {
        $permissions = [
            [
                'key' => 'field_ops',
                'name' => 'Field Operations',
                'children' => [
                    ['key' => 'attendance', 'name' => 'Attendance Tracking'],
                    ['key' => 'visits', 'name' => 'Shop Visits & Check-ins'],
                    ['key' => 'tasks', 'name' => 'Task Management'],
                    ['key' => 'product_demos', 'name' => 'Product Demonstrations'],
                    ['key' => 'field_map', 'name' => 'Field Team Location Map'],
                ],
            ],
            [
                'key' => 'sales_ops',
                'name' => 'Sales & Finance',
                'children' => [
                    ['key' => 'orders', 'name' => 'Orders Management'],
                    ['key' => 'orders.create', 'name' => 'Create Orders'],
                    ['key' => 'payments', 'name' => 'Payment Collection & Ledger'],
                    ['key' => 'expenses', 'name' => 'Field Expenses Logging'],
                    ['key' => 'dollar_connect', 'name' => 'Dollar Connect Overdue Invoices'],
                ],
            ],
            [
                'key' => 'catalog_ops',
                'name' => 'Catalog & Inventory',
                'children' => [
                    ['key' => 'products', 'name' => 'Product Catalog & Stock'],
                    ['key' => 'gtin', 'name' => 'Barcode / GTIN Scanning'],
                ],
            ],
            [
                'key' => 'admin_ops',
                'name' => 'Administration & Settings',
                'children' => [
                    ['key' => 'settings.users', 'name' => 'User & Staff Management'],
                    ['key' => 'settings.roles', 'name' => 'Role & Permission Assignment'],
                ],
            ],
        ];

        return response()->json(['permissions' => $permissions]);
    }

    /**
     * Store a newly created role in storage.
     */
    public function store(Request $request): JsonResponse
    {
        if (! $this->canManageRoles($request->user())) {
            return response()->json(['message' => 'Unauthorized to manage roles'], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255|unique:roles,name',
            'description' => 'nullable|string|max:500',
            'permission_type' => 'required|in:all,custom',
            'permissions' => 'nullable|array',
        ]);

        $role = Role::create([
            'name' => $request->name,
            'description' => $request->description,
            'permission_type' => $request->permission_type,
            'permissions' => $request->permission_type === 'all' ? null : ($request->permissions ?? []),
        ]);

        return response()->json([
            'success' => true,
            'role_id' => $role->id,
            'message' => 'Role created successfully',
        ], 201);
    }

    /**
     * Update the specified role in storage.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        if (! $this->canManageRoles($request->user())) {
            return response()->json(['message' => 'Unauthorized to manage roles'], 403);
        }

        $role = Role::find($id);
        if (! $role) {
            return response()->json(['message' => 'Role not found'], 404);
        }

        $request->validate([
            'name' => 'required|string|max:255|unique:roles,name,'.$id,
            'description' => 'nullable|string|max:500',
            'permission_type' => 'required|in:all,custom',
            'permissions' => 'nullable|array',
        ]);

        $role->update([
            'name' => $request->name,
            'description' => $request->description,
            'permission_type' => $request->permission_type,
            'permissions' => $request->permission_type === 'all' ? null : ($request->permissions ?? []),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Role updated successfully',
        ]);
    }

    /**
     * Remove the specified role from storage.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        if (! $this->canManageRoles($request->user())) {
            return response()->json(['message' => 'Unauthorized to manage roles'], 403);
        }

        $role = Role::find($id);
        if (! $role) {
            return response()->json(['message' => 'Role not found'], 404);
        }

        if ($role->permission_type === 'all') {
            $allRoleCount = Role::where('permission_type', 'all')->count();
            if ($allRoleCount <= 1) {
                return response()->json(['message' => 'Cannot delete the master Administrator role'], 422);
            }
        }

        if ($role->admins()->count() > 0) {
            return response()->json(['message' => 'Cannot delete role assigned to active users'], 422);
        }

        $role->delete();

        return response()->json([
            'success' => true,
            'message' => 'Role deleted successfully',
        ]);
    }

    private function canManageRoles($user): bool
    {
        if (! $user || ! $user->role) {
            return false;
        }

        if ($user->role->permission_type === 'all') {
            return true;
        }

        return $user->hasPermission('settings.roles') || $user->hasPermission('settings.roles.create') || $user->hasPermission('settings.roles.edit');
    }
}
