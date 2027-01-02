<?php

namespace Webkul\ShopManagement\Http\Controllers\Admin;

use Illuminate\Routing\Controller;
use Webkul\ShopManagement\Repositories\ShopRepository;
use Webkul\ShopManagement\Repositories\VisitRepository;

class VisitController extends Controller
{
    protected $visitRepository;

    protected $shopRepository;

    public function __construct(
        VisitRepository $visitRepository,
        ShopRepository $shopRepository
    ) {
        $this->visitRepository = $visitRepository;
        $this->shopRepository = $shopRepository;
    }

    public function index()
    {
        $visits = $this->visitRepository
            ->with(['shop', 'user'])
            ->orderBy('id', 'desc')
            ->get();

        return view('shopmanagement::admin.visits.index', compact('visits'));
    }

    public function show($id)
    {
        $visit = $this->visitRepository
            ->with(['shop', 'user'])
            ->findOrFail($id);

        return view('shopmanagement::admin.visits.show', compact('visit'));
    }
}
