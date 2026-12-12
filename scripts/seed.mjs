// Inserts the default programmes (services table). Existing slugs are left untouched, so it is safe to re-run.
// Usage: npm run db:seed
import { connect } from "./_db.mjs";

// Starter programmes (academy / track days). Edit texts and add prices in /admin/services.
const services = [
  {
    slug: "motosiklet-pist-gunu", icon: "moto",
    title_tr: "Motosiklet Pist Günü", title_en: "Motorcycle Track Day",
    summary_tr: "Kendi motosikletinizle, seviyenize göre ayrılmış gruplarda güvenli ve serbest pist seansları.",
    summary_en: "Ride your own bike in safe, open track sessions with groups split by experience level.",
    features_tr: ["Başlangıç, orta ve ileri seviye grupları", "Sürüş öncesi brifing", "Zaman ölçümü", "Pist görevlileri ve sağlık ekibi"],
    features_en: ["Beginner, intermediate and advanced groups", "Pre-session briefing", "Lap timing", "Marshals and medical team"],
  },
  {
    slug: "motosiklet-akademisi", icon: "helmet",
    title_tr: "Motosiklet Sürüş Akademisi", title_en: "Motorcycle Riding Academy",
    summary_tr: "Temel pist tekniğinden yarış hazırlığına: teori, eğitmen eşliğinde pist ve veri analizi.",
    summary_en: "From basic track technique to race preparation: theory, coached track time and data analysis.",
    features_tr: ["Gövde pozisyonu ve frenleme", "İdeal çizgi ve viraj tekniği", "Bire bir eğitmen geri bildirimi", "Video ve veri analizi"],
    features_en: ["Body position and braking", "Racing line and cornering", "One-to-one instructor feedback", "Video and data analysis"],
  },
  {
    slug: "otomobil-pist-egitimi", icon: "wheel",
    title_tr: "Otomobil Pist Eğitimi", title_en: "Car Track Training",
    summary_tr: "Otomobilinizle pistte kontrolü, frenlemeyi ve doğru çizgiyi eğitmen eşliğinde öğrenin.",
    summary_en: "Learn car control, braking and the right line on track with an instructor.",
    features_tr: ["Araç kontrolü ve ağırlık transferi", "Frenleme noktaları", "Yan koltukta eğitmen", "Güvenlik ekipmanı kontrolü"],
    features_en: ["Car control and weight transfer", "Braking points", "Instructor in the passenger seat", "Safety equipment check"],
  },
  {
    slug: "drift-deneyimi", icon: "tire",
    title_tr: "Drift & Kontrol Deneyimi", title_en: "Drift & Car Control Experience",
    summary_tr: "Kontrollü kayma, toparlama ve araç hâkimiyeti üzerine eğlenceli ve öğretici bir gün.",
    summary_en: "A fun and educational day on controlled slides, recovery and car handling.",
    features_tr: ["Islak zemin ve kayma pratiği", "Kademeli egzersizler", "Eğitmen gözetimi"],
    features_en: ["Wet surface and slide practice", "Step-by-step exercises", "Instructor supervision"],
  },
  {
    slug: "kurumsal-etkinlik", icon: "users",
    title_tr: "Kurumsal Pist Etkinlikleri", title_en: "Corporate Track Events",
    summary_tr: "Ekipler ve müşteriler için pist deneyimi, yarış simülasyonu ve ikramlı özel organizasyonlar.",
    summary_en: "Private events for teams and clients: track experience, race simulation and hospitality.",
    features_tr: ["Size özel program", "Eğitmenli pist turları", "Ödül töreni ve fotoğraf çekimi"],
    features_en: ["Tailored programme", "Instructor-led track laps", "Award ceremony and photo shoot"],
  },
  {
    slug: "yaris-destek", icon: "tool",
    title_tr: "Yarış Destek Paketi", title_en: "Race Support Package",
    summary_tr: "Şampiyonaya katılmak isteyen sporculara teknik destek, pit ekibi ve lojistik.",
    summary_en: "Technical support, pit crew and logistics for riders and drivers entering championships.",
    features_tr: ["Pit ekibi ve teknik destek", "Lastik ve set-up danışmanlığı", "Lojistik ve paddock alanı"],
    features_en: ["Pit crew and technical support", "Tyre and set-up advice", "Logistics and paddock space"],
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
  console.log(`${inserted} program eklendi (${services.length - inserted} zaten vardı).`);
} finally {
  await client.end();
}
