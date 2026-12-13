import { logoutAction } from "@/app/account-actions";
import type { Locale } from "@/i18n/config";

export function SignOutButton({ lang, label }: { lang: Locale; label: string }) {
  return (
    <form action={logoutAction}>
      <input type="hidden" name="lang" value={lang} />
      <button type="submit" className="btn-line px-5 py-2.5 text-sm">
        {label}
      </button>
    </form>
  );
}
