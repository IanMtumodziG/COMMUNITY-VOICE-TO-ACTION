import { useState, useRef } from "react";
import { api } from "../../lib/api";
import AuthImage from "../../components/AuthImage";
import type { ReportAttachment, AttachmentResponse } from "../../types";

function generateKey(): string {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

function IconCamera() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>;
}
function IconX() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
}
function IconRefresh() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>;
}

const ACCEPTED = ".jpg,.jpeg,.png,.webp";
const MAX_SIZE = 5 * 1024 * 1024;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props {
  reportId: number;
  attachments: ReportAttachment[];
  onAttachmentsChange: (attachments: ReportAttachment[]) => void;
}

interface PendingUpload {
  id: string;
  file: File;
  preview: string;
  status: "uploading" | "done" | "error";
  error?: string;
  attachment?: ReportAttachment;
  idempotencyKey: string;
}

export default function PhotoUpload({ reportId, attachments, onAttachmentsChange }: Props) {
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const totalCount = attachments.length + pending.filter((p) => p.status === "done").length;
  const canUpload = totalCount + pending.filter((p) => p.status === "uploading").length < 5;

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.size > MAX_SIZE) {
        setPending((prev) => [
          ...prev,
          {
            id: generateKey(),
            file,
            preview: "",
            status: "error",
            error: "File exceeds 5 MB limit",
            idempotencyKey: generateKey(),
          },
        ]);
        return;
      }

      const preview = URL.createObjectURL(file);
      const key = generateKey();
      const upload: PendingUpload = {
        id: key,
        file,
        preview,
        status: "uploading",
        idempotencyKey: key,
      };

      setPending((prev) => [...prev, upload]);
      doUpload(upload);
    });

    if (fileRef.current) fileRef.current.value = "";
  }

  async function doUpload(upload: PendingUpload) {
    try {
      const formData = new FormData();
      formData.append("photo", upload.file);
      formData.append("idempotency_key", upload.idempotencyKey);

      const res = await api.upload<AttachmentResponse>(
        `/reports/${reportId}/attachments`,
        formData
      );

      setPending((prev) =>
        prev.map((p) =>
          p.id === upload.id
            ? { ...p, status: "done", attachment: res.attachment }
            : p
        )
      );

      onAttachmentsChange([...attachments, res.attachment]);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setPending((prev) =>
        prev.map((p) =>
          p.id === upload.id
            ? { ...p, status: "error", error: e.message || "Upload failed" }
            : p
        )
      );
    }
  }

  function retryUpload(uploadId: string) {
    const upload = pending.find((p) => p.id === uploadId);
    if (!upload) return;

    setPending((prev) =>
      prev.map((p) => (p.id === uploadId ? { ...p, status: "uploading", error: undefined } : p))
    );
    doUpload(upload);
  }

  function removePending(uploadId: string) {
    setPending((prev) => {
      const item = prev.find((p) => p.id === uploadId);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((p) => p.id !== uploadId);
    });
  }

  async function removeAttachment(attachmentId: number) {
    try {
      await api.delete(`/reports/${reportId}/attachments/${attachmentId}`);
      onAttachmentsChange(attachments.filter((a) => a.id !== attachmentId));
      setPending((prev) => prev.filter((p) => p.attachment?.id !== attachmentId));
    } catch {
      // silent fail — already removed or permission issue
    }
  }

  return (
    <div className="photo-section">
      <div className="photo-header">
        <div className="photo-header-icon"><IconCamera /></div>
        <div>
          <h3 className="photo-title">Photo Evidence</h3>
          <p className="photo-hint">Optional — up to 5 photos, max 5 MB each (JPEG, PNG, WebP)</p>
        </div>
      </div>

      {/* Existing + uploaded thumbnails */}
      {(attachments.length > 0 || pending.length > 0) && (
        <div className="photo-grid">
          {attachments.map((att) => (
            <div key={att.id} className="photo-thumb">
              <AuthImage
                src={`/api/v1/reports/${reportId}/attachments/${att.id}/file`}
                alt={att.original_filename}
                loading="lazy"
              />
              <button
                type="button"
                className="photo-thumb-remove"
                onClick={() => removeAttachment(att.id)}
                title="Remove"
              >
                <IconX />
              </button>
              <span className="photo-thumb-name">{att.original_filename}</span>
              <span className="photo-thumb-size">{formatSize(att.file_size)}</span>
            </div>
          ))}

          {pending.map((p) => (
            <div key={p.id} className={`photo-thumb ${p.status}`}>
              {p.preview && <img src={p.preview} alt={p.file.name} />}
              {p.status === "uploading" && <div className="photo-thumb-loader" />}
              {p.status === "error" && (
                <div className="photo-thumb-error">
                  <span>{p.error}</span>
                  <button type="button" onClick={() => retryUpload(p.id)} className="photo-retry-btn">
                    <IconRefresh /> Retry
                  </button>
                </div>
              )}
              <button
                type="button"
                className="photo-thumb-remove"
                onClick={() => removePending(p.id)}
                title="Remove"
              >
                <IconX />
              </button>
              <span className="photo-thumb-name">{p.file.name}</span>
            </div>
          ))}
        </div>
      )}

      {/* Upload button */}
      {canUpload && (
        <label className="photo-upload-btn">
          <IconCamera />
          <span>Add Photo</span>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED}
            capture="environment"
            onChange={handleFileSelect}
            hidden
          />
        </label>
      )}
    </div>
  );
}
