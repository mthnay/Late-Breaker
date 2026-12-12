import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="grid min-h-screen place-items-center text-center">
      <div>
        <p className="font-mono text-sm text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Kayıt bulunamadı</h1>
        <Link href="/admin" className="btn-primary mt-6">
          Panele dön
        </Link>
      </div>
    </main>
  );
}
