<?php

namespace Webkul\MobileApi\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Webkul\PaymentCollection\Models\Payment;
use Webkul\PaymentCollection\Repositories\PaymentRepository;
use Webkul\Sales\Models\Order;
use Webkul\ShopManagement\Models\Visit;
use Webkul\ShopManagement\Repositories\ShopRepository;

class PaymentController extends Controller
{
    protected $paymentRepository;

    protected $shopRepository;

    public function __construct(PaymentRepository $paymentRepository, ShopRepository $shopRepository)
    {
        $this->paymentRepository = $paymentRepository;
        $this->shopRepository = $shopRepository;
    }

    /**
     * Latest payments collected by the signed-in employee.
     */
    public function index(): JsonResponse
    {
        $payments = Payment::with('shop:id,name')
            ->where('collected_by', Auth::id())
            ->orderByDesc('payment_date')
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        return response()->json([
            'payments' => $payments->map(fn ($p) => [
                'id' => $p->id,
                'shop_id' => $p->shop_id,
                'shop_name' => $p->shop?->name,
                'order_id' => $p->order_id,
                'amount' => $p->amount,
                'mode' => $p->payment_mode,
                'date' => $p->payment_date?->toDateString(),
                'reference_no' => $p->reference_no,
            ]),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = Auth::user();

        $data = $request->validate([
            'order_id' => 'sometimes|exists:orders,id',
            'shop_id' => 'required|exists:shops,id',
            'amount' => 'required|numeric|min:0',
            'payment_mode' => 'required|in:cash,upi,bank_transfer',
            'reference_no' => 'nullable|string|max:255',
            'payment_date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $hasVisited = Visit::where('user_id', $user->id)
            ->where('shop_id', $data['shop_id'])
            ->exists();

        if (! $hasVisited) {
            return response()->json(['message' => 'Shop not found'], 404);
        }

        if (! empty($data['order_id'])) {
            $order = Order::find($data['order_id']);
            if (! $order) {
                return response()->json(['message' => 'Order not found'], 404);
            }

            if ((int) $order->shop_id !== (int) $data['shop_id']) {
                return response()->json(['message' => 'Order not found'], 404);
            }
        }

        $data['collected_by'] = $user->id;

        $payment = $this->paymentRepository->create($data);

        return response()->json(['success' => true, 'payment_id' => $payment->id], 201);
    }

    public function dealerLedger($shopId): JsonResponse
    {
        $payments = $this->paymentRepository->getDealerLedger($shopId);

        return response()->json([
            'payments' => $payments->map(fn ($p) => [
                'id' => $p->id,
                'amount' => $p->amount,
                'mode' => $p->payment_mode,
                'date' => $p->payment_date,
                'reference_no' => $p->reference_no,
                'order_id' => $p->order_id,
            ]),
            'total_paid' => $payments->sum('amount'),
        ]);
    }
}
