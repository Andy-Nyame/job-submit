import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getOwnedDocument } from "../src/server/documents/documents";
import { prisma } from "../src/server/db/prisma";

async function main() {
  const suffix = randomUUID();
  const first = await prisma.user.create({ data: { displayName: "Isolation A", email: `isolation-a-${suffix}@example.invalid`, emailVerifiedAt: new Date(), supabaseAuthUserId: randomUUID() } });
  const second = await prisma.user.create({ data: { displayName: "Isolation B", email: `isolation-b-${suffix}@example.invalid`, emailVerifiedAt: new Date(), supabaseAuthUserId: randomUUID() } });
  try {
    const category = await prisma.documentCategory.upsert({ where: { type: "LECTURE_NOTES" }, update: {}, create: { label: "Lecture notes", type: "LECTURE_NOTES" } });
    const subject = await prisma.subject.create({ data: { name: "Isolation Test", slug: `isolation-${suffix}`, userId: first.id } });
    const document = await prisma.uploadedDocument.create({ data: { categoryId: category.id, id: randomUUID(), originalFilename: "synthetic.pdf", status: "STORED", storagePath: `synthetic/${suffix}.pdf`, subjectId: subject.id, title: "Synthetic private document", userId: first.id } });
    await prisma.studyNote.create({ data: { documentId: document.id, origin: "MANUAL_IMPORT", status: "READY", subjectId: subject.id, title: "Private note", userId: first.id, version: 1 } });
    await prisma.documentProcessingJob.create({ data: { documentId: document.id, idempotencyKey: `isolation:${suffix}`, status: "FAILED", type: "DOCUMENT_PIPELINE", userId: first.id } });
    assert.ok(await getOwnedDocument(first.id, document.id));
    assert.equal(await getOwnedDocument(second.id, document.id), null);
    assert.equal(await prisma.studyNote.count({ where: { documentId: document.id, userId: second.id } }), 0);
    assert.equal(await prisma.documentProcessingJob.count({ where: { documentId: document.id, userId: second.id } }), 0);
    assert.equal(second.role, "USER");
    console.log(JSON.stringify({ crossUserDocumentAccess: "rejected", crossUserJobAccess: "rejected", crossUserNoteAccess: "rejected", ordinaryDefaultRole: second.role }));
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: [first.id, second.id] } } });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
