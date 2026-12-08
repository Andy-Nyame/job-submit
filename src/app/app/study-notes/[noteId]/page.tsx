import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReaderControls } from "@/components/study/reader-controls";
import { lessonSchema } from "@/server/processing/schemas";
import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { getPreferences } from "@/server/settings/preferences";

import { addAnnotationAction, addBookmarkAction, editSectionAction } from "./actions";

export const metadata: Metadata = { title: "Study reader" };

function SectionContent({ value }: { value: unknown }) {
  if (typeof value === "object" && value && "editedText" in value && typeof value.editedText === "string") {
    return <div className="lesson-paragraphs">{value.editedText.split(/\n\n+/u).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
  }
  const parsed = lessonSchema.safeParse(value);
  if (!parsed.success) return <pre className="structured-fallback">{JSON.stringify(value, null, 2)}</pre>;
  const lesson = parsed.data;
  return <div className="lesson-content"><p className="lesson-overview">{lesson.overview}</p><section className="learning-objectives"><h4>Learning objectives</h4><ul>{lesson.learningObjectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></section>{lesson.sections.map((section, index) => <section className="lesson-block" key={`${section.heading}-${index}`}><div className="lesson-block-heading"><h4>{section.heading}</h4><span className={`grounding grounding-${section.grounding.toLowerCase()}`}>{section.grounding.replaceAll("_", " ").toLowerCase()}</span></div>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.definitions.length ? <div className="definition-list"><h5>Definitions</h5><dl>{section.definitions.map((definition) => <div key={definition.term}><dt>{definition.term}</dt><dd>{definition.meaning}</dd></div>)}</dl></div> : null}{section.formulas.map((formula) => <div className="formula" key={formula.expression}><code>{formula.expression}</code><p>{formula.explanation}</p></div>)}{section.workedExamples.map((example, exampleIndex) => <div className="worked-example" key={exampleIndex}><h5>Worked example</h5><p><strong>Problem:</strong> {example.problem}</p><ol>{example.steps.map((step) => <li key={step}>{step}</li>)}</ol><p><strong>Answer:</strong> {example.answer}</p></div>)}{section.comparisons.map((comparison) => <div className="comparison-table" key={comparison.heading}><h5>{comparison.heading}</h5><table><tbody>{comparison.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>)}{section.commonMistakes.length ? <aside className="mistakes"><h5>Common mistakes</h5><ul>{section.commonMistakes.map((item) => <li key={item}>{item}</li>)}</ul></aside> : null}{section.examTechniques.length ? <aside className="exam-techniques"><h5>Examination technique</h5><ul>{section.examTechniques.map((item) => <li key={item}>{item}</li>)}</ul></aside> : null}<div className="key-points"><h5>Key revision points</h5><ul>{section.keyPoints.map((point) => <li key={point}>{point}</li>)}</ul></div>{section.uncertainty ? <p className="source-callout"><strong>Needs review:</strong> {section.uncertainty}</p> : null}</section>)}<section className="revision-checklist"><h4>Revision checklist</h4><ul>{lesson.revisionChecklist.map((item) => <li key={item}>{item}</li>)}</ul></section></div>;
}

export default async function StudyReaderPage({ params, searchParams }: { params: Promise<{ noteId: string }>; searchParams: Promise<{ chapter?: string; q?: string; view?: string }> }) {
  const user = await requireUser();
  const { noteId } = await params;
  const [note, preferences, query] = await Promise.all([
    prisma.studyNote.findFirst({
      where: { id: noteId, userId: user.id },
      include: {
        document: { select: { id: true, examinationYear: true, title: true } },
        subject: { select: { name: true } },
        pack: { select: { id: true, title: true } },
        chapters: { orderBy: { position: "asc" }, include: { sections: { orderBy: { position: "asc" }, include: { references: { include: { page: { select: { pageNumber: true } } } }, highlights: { where: { userId: user.id } }, bookmarks: { where: { userId: user.id } }, personalNotes: { where: { userId: user.id } } } } } },
        readingProgress: { where: { userId: user.id }, take: 1 },
      },
    }),
    getPreferences(user.id),
    searchParams,
  ]);
  if (!note) notFound();
  const requestedPosition = Number(query.chapter);
  const completeView = query.view === "all";
  const search = query.q?.trim().toLowerCase() ?? "";
  const selected = note.chapters.find((chapter) => chapter.position === requestedPosition) ?? note.chapters[0] ?? null;
  const visibleChapters = completeView ? note.chapters : selected ? [selected] : [];
  const searchedChapters = search ? note.chapters.filter((chapter) => `${chapter.title} ${chapter.summary ?? ""} ${JSON.stringify(chapter.sections.map((section) => section.content))}`.toLowerCase().includes(search)) : visibleChapters;
  const chapters = search ? searchedChapters : visibleChapters;
  const selectedIndex = selected ? note.chapters.findIndex((chapter) => chapter.id === selected.id) : -1;
  const progress = note.readingProgress[0];

  return <div className="reader-shell">
    <header className="reader-header"><div><p className="eyebrow">{note.subject?.name ?? note.pack?.title ?? "Study notes"}</p><h1>{note.title}</h1><p>Version {note.version} · {note.origin.replaceAll("_", " ").toLowerCase()} · {note.status.toLowerCase()}</p></div><div className="reader-header-actions"><Link className="button secondary" href={note.document ? `/app/library/${note.document.id}` : "/app/study-notes"}>Exit reader</Link></div></header>
    <div className="reader-toolbar"><form className="reader-search"><label className="sr-only" htmlFor="note-search">Search within notes</label><input className="input" defaultValue={query.q} id="note-search" name="q" placeholder="Search within these notes" /><button className="button secondary" type="submit">Search</button></form><div className="view-switch"><Link className={completeView ? "" : "is-current"} href={`/app/study-notes/${note.id}?chapter=${selected?.position ?? 1}`}>Chapter view</Link><Link className={completeView ? "is-current" : ""} href={`/app/study-notes/${note.id}?view=all`}>Complete note</Link></div><ReaderControls chapterId={completeView ? null : selected?.id ?? null} initialFontScale={preferences.studyFontScale} noteId={note.id} sectionId={completeView ? null : selected?.sections[0]?.id ?? null} /></div>
    <div className="reader-grid"><aside className="reader-toc"><h2>Contents</h2><nav>{note.chapters.map((chapter) => <Link aria-current={!completeView && selected?.id === chapter.id ? "page" : undefined} href={`/app/study-notes/${note.id}?chapter=${chapter.position}`} key={chapter.id}><span>{chapter.position}</span>{chapter.title}</Link>)}</nav><div className="reading-progress"><strong>{Math.round((progress?.progressBasisPoints ?? 0) / 100)}%</strong><span>chapters marked complete</span></div></aside>
      <main className="reader-main">{search ? <p className="search-summary">{chapters.length} chapter{chapters.length === 1 ? "" : "s"} matched “{query.q}”.</p> : null}{chapters.map((chapter) => <article className="study-chapter" id={`chapter-${chapter.position}`} key={chapter.id}><header><p className="eyebrow">Chapter {chapter.position}</p><h2>{chapter.title}</h2>{chapter.summary ? <p className="chapter-summary">{chapter.summary}</p> : null}</header>{chapter.sections.map((section) => <section className="study-section" id={`section-${section.id}`} key={section.id}><div className="section-title-row"><h3>{section.heading}</h3><form action={addBookmarkAction}><input name="noteId" type="hidden" value={note.id} /><input name="sectionId" type="hidden" value={section.id} /><button className="text-button" type="submit">{section.bookmarks.length ? "Bookmarked" : "Bookmark"}</button></form></div><SectionContent value={section.content} />{section.references.length ? <footer className="source-references"><strong>Source references</strong>{section.references.map((reference) => <span key={reference.id}>{reference.sourceLabel ?? (reference.page ? `Original page ${reference.page.pageNumber}` : "Source reference")}</span>)}</footer> : null}<details className="annotation-panel"><summary>Highlight or add a personal note</summary><form action={addAnnotationAction}><input name="noteId" type="hidden" value={note.id} /><input name="sectionId" type="hidden" value={section.id} /><div className="field"><label htmlFor={`highlight-${section.id}`}>Text to highlight</label><textarea className="input textarea" id={`highlight-${section.id}`} name="selectedText" required /></div><div className="field"><label htmlFor={`personal-${section.id}`}>Personal note (optional)</label><textarea className="input textarea" id={`personal-${section.id}`} name="personalNote" /></div><button className="button secondary" type="submit">Save annotation</button></form>{section.highlights.map((highlight) => <blockquote key={highlight.id}>{highlight.selectedText}{highlight.note ? <small>{highlight.note}</small> : null}</blockquote>)}</details><details className="annotation-panel"><summary>Edit or correct this section as a new note version</summary><form action={editSectionAction}><input name="noteId" type="hidden" value={note.id} /><input name="sectionId" type="hidden" value={section.id} /><div className="field"><label htmlFor={`heading-${section.id}`}>Heading</label><input className="input" defaultValue={section.heading} id={`heading-${section.id}`} name="heading" required /></div><div className="field"><label htmlFor={`content-${section.id}`}>Corrected study content</label><textarea className="input textarea editor-textarea" defaultValue={typeof section.content === "object" && section.content && "editedText" in section.content ? String(section.content.editedText) : chapter.summary ?? ""} id={`content-${section.id}`} name="content" required /></div><button className="button" type="submit">Save as new version</button></form></details></section>)}</article>)}{!chapters.length ? <div className="card card-body"><h2>No matching content</h2><p>Try another search or clear the query.</p></div> : null}
        {!search && !completeView && selected ? <nav className="chapter-navigation">{selectedIndex > 0 ? <Link className="button secondary" href={`/app/study-notes/${note.id}?chapter=${note.chapters[selectedIndex - 1].position}`}>Previous chapter</Link> : <span />}{selectedIndex < note.chapters.length - 1 ? <Link className="button" href={`/app/study-notes/${note.id}?chapter=${note.chapters[selectedIndex + 1].position}`}>Next chapter</Link> : <div className="take-test-prep"><strong>Ready to practise?</strong><p>Original questions are preserved. Full test execution arrives in Phase 3.</p>{note.document ? <Link className="button" href={`/app/library/${note.document.id}?view=test`}>Take a Test</Link> : <button className="button" disabled type="button">Test unavailable for this note</button>}</div>}</nav> : null}
      </main>
    </div>
  </div>;
}
