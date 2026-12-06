<?php

namespace App\Http\Controllers;

use App\Models\Incident;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class MapController extends Controller
{
    public function incidents(): JsonResponse
    {
        $incidentItems = Incident::select([
                'incidents.id',
                'incidents.reference',
                'incidents.title',
                'incidents.status',
                'incidents.response_status',
                'incidents.created_at',
                'categories.name as category_name',
                'communities.name as community_name',
                'rl.latitude',
                'rl.longitude',
            ])
            ->join('categories', 'incidents.category_id', '=', 'categories.id')
            ->join('communities', 'incidents.community_id', '=', 'communities.id')
            ->join('reports', function ($join) {
                $join->on('reports.incident_id', '=', 'incidents.id');
            })
            ->join('report_locations as rl', 'rl.report_id', '=', 'reports.id')
            ->groupBy([
                'incidents.id',
                'incidents.reference',
                'incidents.title',
                'incidents.status',
                'incidents.response_status',
                'incidents.created_at',
                'categories.name',
                'communities.name',
                'rl.latitude',
                'rl.longitude',
            ])
            ->get()
            ->unique('id')
            ->map(function ($incident) {
                return [
                    'id' => $incident->id,
                    'type' => 'incident',
                    'reference' => $incident->reference,
                    'title' => $incident->title,
                    'category_name' => $incident->category_name,
                    'community_name' => $incident->community_name,
                    'status' => $incident->status,
                    'response_status' => $incident->response_status,
                    'latitude' => (float) $incident->latitude,
                    'longitude' => (float) $incident->longitude,
                    'reports_count' => DB::table('reports')
                        ->where('incident_id', $incident->id)
                        ->count(),
                    'created_at' => $incident->created_at,
                ];
            })
            ->values();

        $standaloneReports = DB::table('reports')
            ->join('report_locations as rl', 'rl.report_id', '=', 'reports.id')
            ->join('categories', 'reports.category_id', '=', 'categories.id')
            ->join('communities', 'reports.community_id', '=', 'communities.id')
            ->whereNull('reports.incident_id')
            ->select([
                'reports.id',
                'reports.reference_number as reference',
                'reports.description',
                'reports.status',
                'reports.created_at',
                'categories.name as category_name',
                'communities.name as community_name',
                'rl.latitude',
                'rl.longitude',
            ])
            ->get()
            ->map(function ($report) {
                $title = mb_strlen($report->description) > 60
                    ? mb_substr($report->description, 0, 60) . '...'
                    : $report->description;

                return [
                    'id' => $report->id,
                    'type' => 'report',
                    'reference' => $report->reference,
                    'title' => $title,
                    'category_name' => $report->category_name,
                    'community_name' => $report->community_name,
                    'status' => $report->status,
                    'response_status' => $report->status,
                    'latitude' => (float) $report->latitude,
                    'longitude' => (float) $report->longitude,
                    'reports_count' => 1,
                    'created_at' => $report->created_at,
                ];
            });

        $all = $incidentItems->concat($standaloneReports)->values();

        return response()->json($all);
    }
}
