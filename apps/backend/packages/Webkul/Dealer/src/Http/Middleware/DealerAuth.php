<?php

namespace Webkul\Dealer\Http\Middleware;

use Closure;
use Illuminate\Support\Facades\Auth;

class DealerAuth
{
    public function handle($request, Closure $next)
    {
        if (! Auth::guard('dealer')->check()) {
            return redirect()->route('dealer.login');
        }

        return $next($request);
    }
}
