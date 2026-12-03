"use server";

import { requireAdmin } from "../../lib/admin";
import { revalidatePath } from "next/cache";
import { createProjectFolder } from "./projects";

export async function addProject(form: FormData) {
  await requireAdmin();
  const name = form.get("slug");
  if (typeof name !== "string") return { error: "Isi nama project." };
  const slug = name.trim();
  try {
    const error = await createProjectFolder(slug);
    if (error) return { error };
  } catch {
    return { error: "Project gagal dibuat. Periksa koneksi database dan folder penyimpanan." };
  }
  revalidatePath("/dashboard");
  return { slug };
}
