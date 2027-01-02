<?php

namespace Webkul\ShopManagement\Http\Controllers\Admin;

use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Webkul\ShopManagement\Repositories\ShopRepository;

class ShopController extends Controller
{
    protected $shopRepository;

    public function __construct(ShopRepository $shopRepository)
    {
        $this->shopRepository = $shopRepository;
    }

    public function index()
    {
        $shops = $this->shopRepository
            ->with(['creator', 'latestVisit'])
            ->orderBy('id', 'desc')
            ->get();

        return view('shopmanagement::admin.shops.index', compact('shops'));
    }

    public function create()
    {
        return view('shopmanagement::admin.shops.create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'mobile' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'gps_address' => 'nullable|string',
            'status' => 'nullable|in:active,inactive',
        ]);

        $data['created_by'] = auth()->guard('admin')->user()->id;
        $data['status'] = $data['status'] ?? 'active';

        $this->shopRepository->create($data);

        session()->flash('success', 'Shop created successfully');

        return redirect()->route('admin.shop-management.shop.index');
    }

    public function edit($id)
    {
        $shop = $this->shopRepository->findOrFail($id);

        return view('shopmanagement::admin.shops.edit', compact('shop'));
    }

    public function update(Request $request, $id)
    {
        $shop = $this->shopRepository->findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'mobile' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'gps_address' => 'nullable|string',
            'status' => 'nullable|in:active,inactive',
        ]);

        $shop->update($data);

        session()->flash('success', 'Shop updated successfully');

        return redirect()->route('admin.shop-management.shop.index');
    }

    public function destroy($id)
    {
        $shop = $this->shopRepository->findOrFail($id);

        $shop->delete();

        session()->flash('success', 'Shop deleted successfully');

        return redirect()->route('admin.shop-management.shop.index');
    }
}
