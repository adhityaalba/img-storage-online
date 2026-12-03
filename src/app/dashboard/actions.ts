"use server";

import { revalidatePath } from "next/cache";
import { createProjectFolder } from "./projects";

export async function addProject(form: FormData) {
  if (process.env.NODE_ENV !== "development") return { error: "Pengelolaan project tersedia di server development lokal." };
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
