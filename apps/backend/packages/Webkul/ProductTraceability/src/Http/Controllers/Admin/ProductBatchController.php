<?php

namespace Webkul\ProductTraceability\Http\Controllers\Admin;

use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Webkul\Product\Models\Product;
use Webkul\ProductTraceability\Repositories\ProductBatchRepository;

class ProductBatchController extends Controller
{
    protected $productBatchRepository;

    public function __construct(ProductBatchRepository $productBatchRepository)
    {
        $this->productBatchRepository = $productBatchRepository;
    }

    public function index()
    {
        $batches = $this->productBatchRepository
            ->with(['product'])
            ->orderBy('id', 'desc')
            ->paginate(50);

        return view('product_traceability::admin.product-batches.index', compact('batches'));
    }

    public function create()
    {
        $products = Product::orderBy('id')->get();

        return view('product_traceability::admin.product-batches.create', compact('products'));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => 'nullable|exists:products,id',
            'gtin' => 'required|string|max:50',
            'batch_no' => 'required|string|max:100',
            'serial_no' => 'nullable|string|max:100',
            'manufacturer_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:manufacturer_date',
        ]);

        $existing = $this->productBatchRepository->findByGtinBatchSerial(
            $data['gtin'],
            $data['batch_no'],
            $data['serial_no'] ?? null
        );

        if ($existing) {
            return back()->withErrors(['gtin' => trans('product_traceability::app.duplicate-batch')]);
        }

        $data['manufacturer_date'] = ! empty($data['manufacturer_date']) ? $data['manufacturer_date'] : null;
        $data['expiry_date'] = ! empty($data['expiry_date']) ? $data['expiry_date'] : null;

        $this->productBatchRepository->create($data);

        session()->flash('success', trans('product_traceability::app.batch-created'));

        return redirect()->route('admin.product-batches.index');
    }

    public function edit($id)
    {
        $batch = $this->productBatchRepository->findOrFail($id);
        $products = Product::orderBy('id')->get();

        return view('product_traceability::admin.product-batches.edit', compact('batch', 'products'));
    }

    public function update(Request $request, $id)
    {
        $batch = $this->productBatchRepository->findOrFail($id);

        $data = $request->validate([
            'product_id' => 'nullable|exists:products,id',
            'gtin' => 'required|string|max:50',
            'batch_no' => 'required|string|max:100',
            'serial_no' => 'nullable|string|max:100',
            'manufacturer_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:manufacturer_date',
        ]);

        $data['manufacturer_date'] = ! empty($data['manufacturer_date']) ? $data['manufacturer_date'] : null;
        $data['expiry_date'] = ! empty($data['expiry_date']) ? $data['expiry_date'] : null;

        $batch->update($data);

        session()->flash('success', trans('product_traceability::app.batch-updated'));

        return redirect()->route('admin.product-batches.index');
    }

    public function destroy($id)
    {
        $batch = $this->productBatchRepository->findOrFail($id);

        $batch->delete();

        session()->flash('success', trans('product_traceability::app.batch-deleted'));

        return redirect()->route('admin.product-batches.index');
    }

    public function downloadQr($id)
    {
        $batch = $this->productBatchRepository->with(['product'])->findOrFail($id);

        $qrCode = $this->generateQrCode($batch);

        return response($qrCode, 200)
            ->header('Content-Type', 'image/svg+xml')
            ->header('Content-Disposition', 'attachment; filename="qr-'.$batch->gtin.'-'.$batch->batch_no.'.svg"');
    }

    public function viewQr($id)
    {
        $batch = $this->productBatchRepository->with(['product'])->findOrFail($id);
        $url = $this->productInformationUrl($batch);
        $qrImage = 'data:image/svg+xml;base64,'.base64_encode($this->generateQrCode($batch));

        return view('product_traceability::admin.product-batches.qr', compact('batch', 'url', 'qrImage'));
    }

    private function generateQrCode($batch): string
    {
        $url = $this->productInformationUrl($batch);

        $renderer = new ImageRenderer(
            new RendererStyle(400, 2),
            new SvgImageBackEnd
        );
        $writer = new Writer($renderer);

        return $writer->writeString($url);
    }

    private function productInformationUrl($batch): string
    {
        $url = route('shop.product-information', [
            'gtin' => $batch->gtin,
            'batch' => $batch->batch_no,
            'serial' => $batch->serial_no,
        ]);

        return $url;
    }

    public function import()
    {
        return view('product_traceability::admin.product-batches.import');
    }

    public function importStore(Request $request)
    {
        $request->validate([
            'csv_file' => 'required|file|mimes:csv,txt|max:2048',
        ]);

        $path = $request->file('csv_file')->getRealPath();
        $handle = fopen($path, 'r');
        $header = fgetcsv($handle, 0, ',');

        $expected = ['product_sku', 'gtin', 'batch_no', 'serial_no', 'manufacturer_date', 'expiry_date'];
        if (! $header || count(array_intersect($expected, $header)) < 3) {
            fclose($handle);
            session()->flash('error', trans('product_traceability::app.invalid-csv'));

            return back();
        }

        $imported = 0;
        $skipped = 0;

        while (($row = fgetcsv($handle, 0, ',')) !== false) {
            $data = array_combine($header, $row);

            if (empty($data['gtin']) || empty($data['batch_no'])) {
                $skipped++;

                continue;
            }

            $productId = null;
            if (! empty($data['product_sku'])) {
                $product = Product::where('sku', $data['product_sku'])->first();
                $productId = $product ? $product->id : null;
            }

            $exists = $this->productBatchRepository->findByGtinBatchSerial(
                $data['gtin'],
                $data['batch_no'],
                $data['serial_no'] ?? null
            );

            if ($exists) {
                $skipped++;

                continue;
            }

            $this->productBatchRepository->create([
                'product_id' => $productId,
                'gtin' => $data['gtin'],
                'batch_no' => $data['batch_no'],
                'serial_no' => $data['serial_no'] ?? null,
                'manufacturer_date' => ! empty($data['manufacturer_date']) ? $data['manufacturer_date'] : null,
                'expiry_date' => ! empty($data['expiry_date']) ? $data['expiry_date'] : null,
            ]);

            $imported++;
        }

        fclose($handle);

        session()->flash('success', trans('product_traceability::app.import-complete', [
            'imported' => $imported,
            'skipped' => $skipped,
        ]));

        return redirect()->route('admin.product-batches.index');
    }
}
