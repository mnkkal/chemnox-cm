<?php

namespace Webkul\Attendance\Services;

use Illuminate\Http\Request;

class FakeGpsDetector
{
    public function detect(Request $request): array
    {
        $isFake = false;
        $reasons = [];

        // Check 1: Accuracy too low (real GPS < 50m)
        if ($request->accuracy && $request->accuracy > 100) {
            $isFake = true;
            $reasons[] = 'Low GPS accuracy';
        }

        // Check 2: Perfect accuracy (suspicious)
        if ($request->accuracy && $request->accuracy == 100) {
            $isFake = true;
            $reasons[] = 'Perfect accuracy (suspicious)';
        }

        // Check 3: Mock location flag
        if ($request->is_mock_location === true || $request->mock_location === 'true') {
            $isFake = true;
            $reasons[] = 'Mock location app detected';
        }

        // Check 4: Impossible speed
        if ($request->speed && $request->speed > 200) {
            $isFake = true;
            $reasons[] = 'Impossible speed detected';
        }

        return [
            'is_fake' => $isFake,
            'reason_text' => implode(', ', $reasons),
        ];
    }
}
