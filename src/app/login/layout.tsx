import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Chi è già collegato va al pannello. Qui e non nel middleware: solo il server sa se la sessione è stata revocata.
export default async function LoginLayout({ children }: { children: React.ReactNode }) {
  if (await isAdminAuthenticated()) redirect("/dashboard");
  return children;
}
