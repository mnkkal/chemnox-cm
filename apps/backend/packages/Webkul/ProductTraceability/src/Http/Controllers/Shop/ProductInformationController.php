<?php

namespace Webkul\ProductTraceability\Http\Controllers\Shop;

use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Webkul\ProductTraceability\Repositories\ProductBatchRepository;

class ProductInformationController extends Controller
{
    protected $productBatchRepository;

    public function __construct(ProductBatchRepository $productBatchRepository)
    {
        $this->productBatchRepository = $productBatchRepository;
    }

    public function index(Request $request)
    {
        $gtin = $request->query('gtin');
        $batchNo = $request->query('batch');
        $serialNo = $request->query('serial');

        $batch = null;
        $error = null;

        if ($gtin && $batchNo) {
            $batch = $this->productBatchRepository->findByGtinBatchSerial($gtin, $batchNo, $serialNo);

            if (! $batch) {
                $batch = $this->productBatchRepository->with(['product'])->where('gtin', $gtin)->first();
            }

            if (! $batch) {
                $error = trans('product_traceability::app.product-not-found');
            }
        }

        return view('product_traceability::shop.product-information', compact('batch', 'gtin', 'batchNo', 'serialNo', 'error'));
    }
}
