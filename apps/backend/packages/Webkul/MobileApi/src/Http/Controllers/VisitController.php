<?php

namespace Webkul\MobileApi\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Webkul\Notification\Services\NotificationHelper;
use Webkul\ShopManagement\Models\Visit;

class VisitController extends Controller
{
    /**
     * The signed-in employee's visits today, plus any visit still open from before.
     */
    public function index(): JsonResponse
    {
        $visits = Visit::where('user_id', Auth::id())
            ->where(fn ($query) => $query
                ->whereDate('visit_date', Carbon::today())
                ->orWhereNull('check_out_time'))
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'visits' => $visits->map(fn ($v) => [
                'id' => $v->id,
                'shop_id' => $v->shop_id,
                'check_in_time' => $v->check_in_time,
                'check_out_time' => $v->check_out_time,
            ]),
        ]);
    }

    public function checkIn(Request $request): JsonResponse
    {
        $user = Auth::user();

        $data = $request->validate([
            'shop_id' => 'required|exists:shops,id',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
        ]);

        $activeVisit = Visit::where('user_id', $user->id)
            ->whereNull('check_out_time')
            ->first();

        if ($activeVisit) {
            return response()->json(['message' => 'Check out from current visit first'], 400);
        }

        $visit = Visit::create([
            'shop_id' => $data['shop_id'],
            'user_id' => $user->id,
            'check_in_time' => now(),
            'check_in_latitude' => $data['latitude'],
            'check_in_longitude' => $data['longitude'],
            'visit_date' => Carbon::today(),
        ]);

        if ($user->manager_id) {
            app(NotificationHelper::class)->sendToUser(
                $user->manager_id,
                'Visit Check-In',
                "{$user->name} checked in at shop #{$data['shop_id']}.",
                [
                    'type' => 'visit_checkin',
                    'link' => '/admin/reports/employee/visits',
                    'additional_data' => ['visit_id' => $visit->id, 'shop_id' => $data['shop_id']],
                ]
            );
        }

        return response()->json(['success' => true, 'visit_id' => $visit->id], 201);
    }

    public function checkOut(Request $request): JsonResponse
    {
        $user = Auth::user();

        $data = $request->validate([
            'visit_id' => 'required|exists:visits,id',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'notes' => 'nullable|string',
        ]);

        $visit = Visit::where('id', $data['visit_id'])
            ->where('user_id', $user->id)
            ->first();

        if (! $visit) {
            return response()->json(['message' => 'Visit not found'], 404);
        }
        if ($visit->check_out_time) {
            return response()->json(['message' => 'Already checked out'], 400);
        }

        $visit->update([
            'check_out_time' => now(),
            'check_out_latitude' => $data['latitude'],
            'check_out_longitude' => $data['longitude'],
            'notes' => $data['notes'] ?? null,
        ]);

        return response()->json(['success' => true, 'duration_minutes' => $visit->check_in_time->diffInMinutes(now())]);
    }
}
