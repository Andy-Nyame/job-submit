"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwner } from "@/server/auth/session";
import { deleteOwnedDocument } from "@/server/documents/documents";

export async function deleteDocumentAction(formData: FormData) {
  const owner = await requireOwner();
  const documentId = formData.get("documentId");
  if (typeof documentId !== "string") return;
  await deleteOwnedDocument(owner.id, documentId);
  revalidatePath("/app");
  revalidatePath("/app/library");
  redirect("/app/library");
}
