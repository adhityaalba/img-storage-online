"use server";

import { redirect } from "next/navigation";
import { clearAdminSession, signIn } from "../../../lib/admin";

export async function login(form: FormData) {
  if (!(await signIn(form.get("username"), form.get("password")))) redirect("/dashboard/login?error=1");
  redirect("/dashboard");
}

export async function logout() {
  await clearAdminSession();
  redirect("/dashboard/login");
}
