<?php

namespace App\Http\Controllers;

use App\Models\Community;
use Illuminate\Http\JsonResponse;

class CommunityController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Community::orderBy('name')->get()
        );
    }
}
