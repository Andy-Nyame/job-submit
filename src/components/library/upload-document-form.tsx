"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  DOCUMENT_TYPES,
  documentStoragePath,
  validatePdfFile,
} from "@/domain/documents";
import { UploadIcon } from "@/components/ui/icons";

export function UploadDocumentForm({ storageConfigured }: { storageConfigured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File)) return setError("Select a PDF file.");

    try {
      validatePdfFile(file);
      const documentId = crypto.randomUUID();
      setUploading(true);
      setProgress(0);
      const blob = await upload(documentStoragePath(documentId), file, {
        access: "private",
        clientPayload: JSON.stringify({
          academicLevel: data.get("academicLevel"),
          documentId,
          examinationYear: data.get("examinationYear"),
          institution: data.get("institution"),
          originalFilename: file.name,
          subject: data.get("subject"),
          title: data.get("title"),
          type: data.get("type"),
        }),
        handleUploadUrl: "/api/documents/upload",
        multipart: file.size > 5 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });
      const completion = await fetch("/api/documents/upload/complete", {
        body: JSON.stringify({ documentId, pathname: blob.pathname }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      if (!completion.ok) {
        const result = (await completion.json().catch(() => null)) as { error?: string } | null;
        throw new Error(result?.error ?? "The private upload could not be finalized.");
      }
      const result = (await completion.json()) as { jobId: string };
      form.reset();
      setProgress(100);
      router.push(`/app/library/${documentId}?job=${encodeURIComponent(result.jobId)}`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The PDF could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="card upload-card" id="upload" onSubmit={onSubmit}>
      <h2>Add study material</h2>
      <p>Original PDFs are stored unchanged and privately. Selectable text is extracted locally; only the configured local Ollama model receives bounded source sections for note generation.</p>
      {!storageConfigured ? <div className="form-message">Private Vercel Blob storage is not configured. Add BLOB_READ_WRITE_TOKEN on the server before uploading.</div> : null}
      {error ? <div className="form-message" role="alert">{error}</div> : null}
      <div className="form-grid" style={{ marginTop: 18 }}>
        <div className="field full file-picker"><label htmlFor="file">PDF file (maximum 25 MB)</label><input accept="application/pdf,.pdf" disabled={!storageConfigured || uploading} id="file" name="file" required type="file" /></div>
        <div className="field"><label htmlFor="title">Document title</label><input className="input" id="title" maxLength={240} name="title" placeholder="e.g. Educational Psychology — Final Paper" required /></div>
        <div className="field"><label htmlFor="subject">Subject</label><input className="input" id="subject" maxLength={160} name="subject" placeholder="e.g. Educational Psychology" required /></div>
        <div className="field"><label htmlFor="type">Document type</label><select className="select" defaultValue="EXAMINATION_PAPER" id="type" name="type">{DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <div className="field"><label htmlFor="academicLevel">Academic level <span className="muted">(optional)</span></label><input className="input" id="academicLevel" maxLength={120} name="academicLevel" /></div>
        <div className="field"><label htmlFor="institution">Institution <span className="muted">(optional)</span></label><input className="input" id="institution" maxLength={200} name="institution" /></div>
        <div className="field"><label htmlFor="examinationYear">Examination year <span className="muted">(optional)</span></label><input className="input" id="examinationYear" max={2100} min={1900} name="examinationYear" type="number" /></div>
      </div>
      <div className="form-actions"><button className="button" disabled={!storageConfigured || uploading} type="submit"><UploadIcon />{uploading ? `Uploading${progress === null ? "" : ` ${progress}%`}` : "Upload PDF"}</button><span className="muted" style={{ fontSize: 12 }}>One unchanged private copy is retained.</span></div>
    </form>
  );
}
