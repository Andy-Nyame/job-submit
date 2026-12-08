"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/server/auth/session";
import { deleteOwnedDocument } from "@/server/documents/documents";

export async function deleteDocumentAction(formData: FormData) {
  const owner = await requireUser();
  const documentId = formData.get("documentId");
  if (typeof documentId !== "string") return;
  await deleteOwnedDocument(owner.id, documentId);
  revalidatePath("/app");
  revalidatePath("/app/library");
  redirect("/app/library");
}
