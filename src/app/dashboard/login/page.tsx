import { redirect } from "next/navigation";
import { hasAdminAccess } from "../../../lib/admin";
import { login } from "./actions";

export default async function LoginPage({searchParams}: {searchParams: Promise<{error?: string}>}) {
  if (await hasAdminAccess()) redirect("/dashboard");
  const {error} = await searchParams;
  return <main>
    <header><span className="mark" aria-hidden="true">a.</span> Alba Storage</header>
    <section>
      <p className="eyebrow">Dashboard</p>
      <h1>Masuk sebagai admin</h1>
      <form action={login} className="projects project-form">
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" required />
        <label htmlFor="password">Password admin</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <p role="alert">Login gagal. Periksa username dan password.</p>}
        <button className="primary" type="submit">Masuk</button>
      </form>
    </section>
  </main>;
}
