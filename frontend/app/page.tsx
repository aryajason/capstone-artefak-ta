import { redirect } from "next/navigation";

export default function HomePage() {
  // Sistem akan otomatis melempar pengguna ke halaman /auth
  redirect("/auth");
}