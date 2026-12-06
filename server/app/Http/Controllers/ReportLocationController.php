<?php

namespace App\Http\Controllers;

use App\Models\Report;
use App\Models\ReportLocation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportLocationController extends Controller
{
    public function store(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $validated = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'accuracy_metres' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'source' => ['required', 'in:gps,map_pin'],
        ]);

        $location = ReportLocation::updateOrCreate(
            ['report_id' => $report->id],
            $validated
        );

        return response()->json([
            'message' => 'Location saved.',
            'location' => $location,
        ]);
    }

    public function show(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $location = $report->location;

        if (!$location) {
            return response()->json(['message' => 'No location recorded.'], 404);
        }

        return response()->json($location);
    }

    public function destroy(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $deleted = ReportLocation::where('report_id', $report->id)->delete();

        if (!$deleted) {
            return response()->json(['message' => 'No location to remove.'], 404);
        }

        return response()->json(['message' => 'Location removed.']);
    }
}
