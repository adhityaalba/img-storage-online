import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { serverSecret } from "./server-secret";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const cookieName = "__Host-alba_admin";
const cookieOptions = { secure: true, httpOnly: true, sameSite: "strict", path: "/" } as const;
const lifetime = 8 * 60 * 60;

async function signature(payload: string) {
  return createHmac("sha256", await serverSecret("admin-session")).update("alba-admin-session:" + payload).digest("hex");
}

export async function hasAdminAccess() {
  const session = (await cookies()).get(cookieName)?.value || "";
  const match = /^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(session);
  if (!match || Number(match[1]) <= Date.now() / 1000) return false;
  const expected = await signature(match[1] + "." + match[2]);
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(match[3], "hex"));
}

export async function requireAdmin() {
  if (!(await hasAdminAccess())) redirect("/dashboard/login");
}

export async function signIn(username: FormDataEntryValue | null, password: FormDataEntryValue | null) {
  if (username !== "admin" || password !== "admin") return false;
  const payload = `${Math.floor(Date.now() / 1000) + lifetime}.${randomBytes(16).toString("hex")}`;
  (await cookies()).set(cookieName, payload + "." + (await signature(payload)), {
    ...cookieOptions, maxAge: lifetime,
  });
  return true;
}

export async function clearAdminSession() {
  (await cookies()).set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}
