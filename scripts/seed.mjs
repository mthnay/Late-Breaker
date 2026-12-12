// Inserts the default services. Existing slugs are left untouched, so it is safe to re-run.
// Usage: npm run db:seed
import { connect } from "./_db.mjs";

const services = [
  {
    slug: "web-development", icon: "web",
    title_tr: "Web Tasarım & Geliştirme", title_en: "Web Design & Development",
    summary_tr: "Hızlı, erişilebilir ve SEO uyumlu kurumsal siteler ve web uygulamaları.",
    summary_en: "Fast, accessible and SEO-friendly corporate sites and web applications.",
    features_tr: ["Özel arayüz tasarımı", "Next.js / React", "Mobil uyumlu", "İçerik yönetimi (CMS)"],
    features_en: ["Custom UI design", "Next.js / React", "Fully responsive", "Content management (CMS)"],
  },
  {
    slug: "e-commerce", icon: "cart",
    title_tr: "E-Ticaret Çözümleri", title_en: "E-Commerce Solutions",
    summary_tr: "Ödeme, kargo ve stok entegrasyonlarıyla satışa hazır online mağazalar.",
    summary_en: "Sales-ready online stores with payment, shipping and inventory integrations.",
    features_tr: ["Sanal POS entegrasyonu", "Ürün & stok yönetimi", "Kampanya altyapısı", "Pazaryeri entegrasyonu"],
    features_en: ["Payment gateway integration", "Product & stock management", "Promotions engine", "Marketplace integrations"],
  },
  {
    slug: "api-development", icon: "code",
    title_tr: "API & Backend Geliştirme", title_en: "API & Backend Development",
    summary_tr: "Mobil ve web uygulamalarınız için güvenli, belgelenmiş REST ve GraphQL servisleri.",
    summary_en: "Secure, documented REST and GraphQL services for your web and mobile apps.",
    features_tr: ["REST / GraphQL", "Kimlik doğrulama", "OpenAPI dokümantasyonu", "Üçüncü parti entegrasyonlar"],
    features_en: ["REST / GraphQL", "Authentication", "OpenAPI documentation", "Third-party integrations"],
  },
  {
    slug: "cloud-hosting", icon: "cloud",
    title_tr: "Bulut & Hosting", title_en: "Cloud & Hosting",
    summary_tr: "Otomatik ölçeklenen, izlenen ve yedeklenen bulut altyapısı kurulumu.",
    summary_en: "Auto-scaling, monitored and backed-up cloud infrastructure setup.",
    features_tr: ["AWS / Vercel / Docker", "CI/CD hatları", "SSL & CDN", "Yedekleme ve izleme"],
    features_en: ["AWS / Vercel / Docker", "CI/CD pipelines", "SSL & CDN", "Backups & monitoring"],
  },
  {
    slug: "seo-performance", icon: "chart",
    title_tr: "SEO & Performans", title_en: "SEO & Performance",
    summary_tr: "Core Web Vitals iyileştirmeleri ve teknik SEO ile daha fazla görünürlük.",
    summary_en: "More visibility through Core Web Vitals improvements and technical SEO.",
    features_tr: ["Teknik SEO denetimi", "Hız optimizasyonu", "Yapısal veri", "Analitik kurulumu"],
    features_en: ["Technical SEO audit", "Speed optimization", "Structured data", "Analytics setup"],
  },
  {
    slug: "maintenance", icon: "tool",
    title_tr: "Bakım & Destek", title_en: "Maintenance & Support",
    summary_tr: "Güncellemeler, güvenlik yamaları ve sürekli iyileştirme ile sorunsuz çalışma.",
    summary_en: "Updates, security patches and continuous improvement for smooth operation.",
    features_tr: ["Güvenlik güncellemeleri", "Uptime takibi", "Aylık raporlama", "Öncelikli destek"],
    features_en: ["Security updates", "Uptime monitoring", "Monthly reports", "Priority support"],
  },
];

const client = connect();
await client.connect();
try {
  let inserted = 0;
  for (const [i, s] of services.entries()) {
    const res = await client.query(
      `INSERT INTO services (slug, icon, sort_order, title_tr, title_en, summary_tr, summary_en, features_tr, features_en)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (slug) DO NOTHING`,
      [s.slug, s.icon, (i + 1) * 10, s.title_tr, s.title_en, s.summary_tr, s.summary_en, s.features_tr, s.features_en],
    );
    inserted += res.rowCount;
  }
  console.log(`${inserted} hizmet eklendi (${services.length - inserted} zaten vardı).`);
} finally {
  await client.end();
}
