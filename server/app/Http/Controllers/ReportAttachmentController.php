<?php

namespace App\Http\Controllers;

use App\Models\Report;
use App\Models\ReportAttachment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportAttachmentController extends Controller
{
    private const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    private const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
    private const MAX_ATTACHMENTS = 5;

    public function index(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        return response()->json($report->attachments()->orderByDesc('created_at')->get());
    }

    public function store(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $request->validate([
            'photo' => ['required', 'file', 'max:5120'],
            'idempotency_key' => ['nullable', 'string', 'max:64'],
        ]);

        $key = $request->input('idempotency_key');
        if ($key) {
            $existing = ReportAttachment::where('idempotency_key', $key)
                ->where('report_id', $report->id)
                ->first();

            if ($existing) {
                return response()->json([
                    'message' => 'Photo already uploaded.',
                    'attachment' => $existing,
                ], 200);
            }
        }

        if ($report->attachments()->count() >= self::MAX_ATTACHMENTS) {
            return response()->json([
                'message' => 'Maximum of ' . self::MAX_ATTACHMENTS . ' photos allowed per report.',
            ], 422);
        }

        $file = $request->file('photo');

        $realMime = $file->getMimeType();
        if (!in_array($realMime, self::ALLOWED_MIMES, true)) {
            return response()->json([
                'message' => 'Only JPEG, PNG and WebP images are accepted.',
            ], 422);
        }

        if ($file->getSize() > self::MAX_FILE_SIZE) {
            return response()->json([
                'message' => 'The file must be under 5 MB.',
            ], 422);
        }

        $storedName = Str::uuid() . '.' . $file->guessExtension();
        $storagePath = 'report-evidence/' . $report->id;

        $file->storeAs($storagePath, $storedName, 'local');

        $attachment = ReportAttachment::create([
            'report_id' => $report->id,
            'uploaded_by' => $request->user()->id,
            'original_filename' => $file->getClientOriginalName(),
            'stored_filename' => $storedName,
            'mime_type' => $realMime,
            'file_size' => $file->getSize(),
            'storage_path' => $storagePath . '/' . $storedName,
            'idempotency_key' => $key,
        ]);

        return response()->json([
            'message' => 'Photo uploaded successfully.',
            'attachment' => $attachment,
        ], 201);
    }

    public function file(Request $request, int $reportId, int $attachmentId): StreamedResponse|JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $attachment = $report->attachments()->find($attachmentId);

        if (!$attachment) {
            return response()->json(['message' => 'Attachment not found.'], 404);
        }

        if (!Storage::disk('local')->exists($attachment->storage_path)) {
            return response()->json(['message' => 'File not found on storage.'], 404);
        }

        return Storage::disk('local')->response(
            $attachment->storage_path,
            $attachment->original_filename,
            ['Content-Type' => $attachment->mime_type]
        );
    }

    public function destroy(Request $request, int $reportId, int $attachmentId): JsonResponse
    {
        $report = $request->user()->reports()->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $attachment = $report->attachments()->find($attachmentId);

        if (!$attachment) {
            return response()->json(['message' => 'Attachment not found.'], 404);
        }

        Storage::disk('local')->delete($attachment->storage_path);
        $attachment->delete();

        return response()->json(['message' => 'Attachment removed.']);
    }
}
