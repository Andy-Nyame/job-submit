"use client";

import { useEffect, useState } from "react";

export function ReaderControls({ chapterId, initialFontScale, noteId, sectionId }: { chapterId: string | null; initialFontScale: number; noteId: string; sectionId: string | null }) {
  const [fontScale, setFontScale] = useState(initialFontScale);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    document.documentElement.style.setProperty("--study-font-scale", String(fontScale / 100));
    return () => { document.documentElement.style.removeProperty("--study-font-scale"); };
  }, [fontScale]);
  useEffect(() => {
    void fetch(`/api/study-notes/${noteId}/progress`, { body: JSON.stringify({ action: "view", chapterId, sectionId }), headers: { "Content-Type": "application/json" }, method: "POST" });
  }, [chapterId, noteId, sectionId]);

  async function changeFont(value: number) {
    setFontScale(value);
    await fetch(`/api/study-notes/${noteId}/progress`, { body: JSON.stringify({ action: "font", fontScale: value }), headers: { "Content-Type": "application/json" }, method: "POST" });
  }

  async function completeChapter() {
    if (!chapterId) return;
    const response = await fetch(`/api/study-notes/${noteId}/progress`, { body: JSON.stringify({ action: "complete", chapterId, sectionId }), headers: { "Content-Type": "application/json" }, method: "POST" });
    setSaved(response.ok);
  }

  return <div className="reader-controls"><label htmlFor="fontScale">Text size</label><select id="fontScale" value={fontScale} onChange={(event) => changeFont(Number(event.target.value))}><option value="90">Small</option><option value="100">Comfortable</option><option value="115">Large</option><option value="130">Extra large</option></select>{chapterId ? <button className="button secondary" onClick={completeChapter} type="button">{saved ? "Chapter completed" : "Mark chapter complete"}</button> : null}</div>;
}
