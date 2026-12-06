import type { Metadata } from "next";
import Link from "next/link";

import { UploadDocumentForm } from "@/components/library/upload-document-form";
import { EmptyState } from "@/components/ui/empty-state";
import { isDocumentStorageConfigured } from "@/config/env";
import { requireOwner } from "@/server/auth/session";
import { listDocuments } from "@/server/documents/documents";

export const metadata: Metadata = { title: "My Library" };

function formatBytes(value: bigint | null) {
  if (value === null) return "Size pending";
  const bytes = Number(value);
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export default async function LibraryPage() {
  const owner = await requireOwner();
  const documents = await listDocuments(owner.id);
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Your sources</p><h1>My Library</h1><p>Keep original examination papers, lecture notes, textbooks, marking schemes, and revision materials in one private workspace.</p></div><a className="button" href="#upload">Add a PDF</a></div>
      <UploadDocumentForm storageConfigured={isDocumentStorageConfigured()} />
      <div className="section-heading"><h2>Documents</h2><p>{documents.length} {documents.length === 1 ? "item" : "items"}</p></div>
      {documents.length ? (
        <div className="document-list">
          {documents.map((document) => (
            <article className="document-row" key={document.id}>
              <div className="document-title"><Link href={`/app/library/${document.id}`}>{document.title}</Link><small>{document.originalFilename}</small></div>
              <div className="document-meta"><strong>{document.subject?.name ?? "No subject"}</strong><span>{document.category.label}</span></div>
              <div className="document-meta"><span>{formatBytes(document.fileSizeBytes)}</span><span>{document.pageCount ? `${document.pageCount} pages` : "Page count pending"}</span></div>
              <div className="row-actions"><span className={`badge ${document.status.toLowerCase()}`}>{document.status.toLowerCase().replaceAll("_", " ")}</span><Link className="link" href={`/app/library/${document.id}`}>Open</Link></div>
            </article>
          ))}
        </div>
      ) : <div className="card"><EmptyState title="Your library is empty" description="Upload a real educational PDF above. myExamPrep will never fill this space with invented documents." /></div>}
    </>
  );
}
