import "server-only";

import { prisma } from "@/server/db/prisma";

export async function buildOwnedStudyPack(userId: string, packId: string) {
  const pack = await prisma.subjectStudyPack.findFirst({
    where: { id: packId, userId },
    include: { documents: { include: { document: { include: { studyNotes: { where: { status: "READY" }, orderBy: { version: "desc" }, take: 1, include: { chapters: { orderBy: { position: "asc" }, include: { sections: { orderBy: { position: "asc" }, include: { references: true } } } } } } } } } } },
  });
  if (!pack) return { status: "NOT_FOUND" as const };
  const sourceNotes = pack.documents.flatMap((link) => link.document.studyNotes.map((note) => ({ document: link.document, note })));
  if (!sourceNotes.length) return { status: "NO_NOTES" as const };
  const maxVersion = (await prisma.studyNote.aggregate({ where: { packId: pack.id }, _max: { version: true } }))._max.version ?? 0;
  const topicGroups = new Map<string, Array<{ chapter: (typeof sourceNotes)[number]["note"]["chapters"][number]; document: (typeof sourceNotes)[number]["document"] }>>();
  for (const source of sourceNotes) for (const chapter of source.note.chapters) {
    const key = chapter.title.toLowerCase().replace(/[^a-z0-9]+/gu, " ").trim();
    const group = topicGroups.get(key) ?? [];
    group.push({ chapter, document: source.document });
    topicGroups.set(key, group);
  }
  const note = await prisma.$transaction(async (transaction) => {
    const created = await transaction.studyNote.create({ data: { origin: "USER_EDITED", packId: pack.id, publishedAt: new Date(), status: "READY", subjectId: pack.subjectId, title: `${pack.title} — Consolidated Study Pack`, userId, version: maxVersion + 1 } });
    let position = 1;
    for (const group of topicGroups.values()) {
      const years = [...new Set(group.map(({ document }) => document.examinationYear).filter((year): year is number => year !== null))].sort();
      const chapter = await transaction.noteChapter.create({ data: { noteId: created.id, position, summary: `Consolidated from ${group.length} source lesson${group.length === 1 ? "" : "s"}${years.length ? ` across ${years.join(", ")}` : ""}. Frequency is source occurrence, not demonstrated mastery.`, title: group[0].chapter.title } });
      const seen = new Set<string>();
      let sectionPosition = 1;
      for (const source of group) for (const section of source.chapter.sections) {
        const fingerprint = JSON.stringify(section.content);
        if (seen.has(fingerprint)) continue;
        seen.add(fingerprint);
        const createdSection = await transaction.noteSection.create({ data: { chapterId: chapter.id, content: JSON.parse(fingerprint) as object, heading: section.heading, kind: section.kind, position: sectionPosition } });
        for (const reference of section.references) await transaction.sourceReference.create({ data: { excerpt: reference.excerpt, noteId: created.id, pageId: reference.pageId, sectionId: createdSection.id, sourceLabel: `${source.document.title}${source.document.examinationYear ? ` (${source.document.examinationYear})` : ""}${reference.sourceLabel ? ` · ${reference.sourceLabel}` : ""}` } });
        sectionPosition += 1;
      }
      position += 1;
    }
    return created;
  });
  return { note, status: "BUILT" as const };
}
