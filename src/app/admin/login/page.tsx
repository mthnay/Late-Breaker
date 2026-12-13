import { redirect } from "next/navigation";

/** The panel has no sign-in of its own: admins sign in with their site account, then come back here. */
export default function LoginPage() {
  redirect(`/tr/account/login?next=${encodeURIComponent("/admin")}`);
}
