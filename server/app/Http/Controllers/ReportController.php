<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReportRequest;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $reports = $request->user()
            ->reports()
            ->with(['category', 'community'])
            ->withCount('attachments')
            ->orderByDesc('created_at')
            ->paginate(20);

        return response()->json($reports);
    }

    public function store(StoreReportRequest $request): JsonResponse
    {
        $key = $request->validated('idempotency_key');

        if ($key) {
            $existing = Report::where('idempotency_key', $key)
                ->where('user_id', $request->user()->id)
                ->with(['category', 'community'])
                ->first();

            if ($existing) {
                return response()->json([
                    'message' => 'Report submitted successfully.',
                    'report' => $existing,
                ], 201);
            }
        }

        $report = DB::transaction(function () use ($request, $key) {
            if ($key) {
                $existing = Report::where('idempotency_key', $key)
                    ->where('user_id', $request->user()->id)
                    ->with(['category', 'community'])
                    ->lockForUpdate()
                    ->first();

                if ($existing) {
                    return $existing;
                }
            }

            $report = Report::create([
                'reference_number' => Report::generateReference(),
                'user_id' => $request->user()->id,
                'category_id' => $request->validated('category_id'),
                'community_id' => $request->validated('community_id'),
                'description' => $request->validated('description'),
                'landmark' => $request->validated('landmark'),
                'contact_info' => $request->validated('contact_info'),
                'idempotency_key' => $key,
            ]);

            $report->load(['category', 'community']);
            return $report;
        });


        return response()->json([
            'message' => 'Report submitted successfully.',
            'report' => $report,
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $report = $request->user()
            ->reports()
            ->with(['category', 'community', 'location', 'attachments', 'clarifications'])
            ->find($id);

        if (!$report) {
            return response()->json([
                'message' => 'Report not found.',
            ], 404);
        }

        return response()->json($report);
    }

    public function storeGuest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'community_id' => ['required', 'exists:communities,id'],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'landmark' => ['required', 'string', 'min:5', 'max:500'],
            'contact_info' => ['nullable', 'string', 'max:500'],
            'guest_name' => ['nullable', 'string', 'max:255'],
            'guest_phone' => ['nullable', 'string', 'max:30'],
            'idempotency_key' => ['nullable', 'string', 'max:64'],
        ]);

        $key = $validated['idempotency_key'] ?? null;

        if ($key) {
            $existing = Report::where('idempotency_key', $key)
                ->whereNull('user_id')
                ->with(['category', 'community'])
                ->first();

            if ($existing) {
                return response()->json([
                    'message' => 'Report submitted successfully.',
                    'report' => $existing,
                ], 201);
            }
        }

        $report = Report::create([
            'reference_number' => Report::generateReference(),
            'user_id' => null,
            'category_id' => $validated['category_id'],
            'community_id' => $validated['community_id'],
            'description' => $validated['description'],
            'landmark' => $validated['landmark'],
            'contact_info' => $validated['contact_info'] ?? null,
            'guest_name' => $validated['guest_name'] ?? null,
            'guest_phone' => $validated['guest_phone'] ?? null,
            'idempotency_key' => $key,
        ]);

        $report->load(['category', 'community']);

        return response()->json([
            'message' => 'Report submitted successfully. Save your reference number to track its progress.',
            'report' => $report,
        ], 201);
    }

    public function track(string $reference): JsonResponse
    {
        $report = Report::where('reference_number', $reference)
            ->with(['category', 'community'])
            ->first();

        if (!$report) {
            return response()->json([
                'message' => 'No report found with that reference number.',
            ], 404);
        }

        return response()->json([
            'reference_number' => $report->reference_number,
            'category' => $report->category,
            'community' => $report->community,
            'landmark' => $report->landmark,
            'status' => $report->status,
            'created_at' => $report->created_at,
        ]);
    }
}
