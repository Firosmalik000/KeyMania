<?php

namespace App\Http\Middleware;

use App\Models\UserToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next, string $mode = 'required'): Response
    {
        $bearer = $request->bearerToken();

        if ($bearer) {
            $hashed = hash('sha256', $bearer);
            $record = UserToken::with('user')->where('token', $hashed)->first();

            if ($record?->user) {
                Auth::setUser($record->user);
                $request->attributes->set('api_token_id', $record->id);
                return $next($request);
            }
        }

        if ($mode === 'optional') {
            return $next($request);
        }

        return response()->json(['message' => 'Unauthenticated.'], 401);
    }
}
