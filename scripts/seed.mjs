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

// Athletes we follow (shown on /athletes, clearly marked as NOT our team). Text only, no photos.
// Checked against the linked public sources on 2026-12-12; line-ups change every season, so
// review them in /admin/athletes before each season and update the check date.
const CHECKED_ON = "2026-12-12";
const athletes = [
  {
    slug: "toprak-razgatlioglu", name: "Toprak Razgatlıoğlu", nationality: "TR", discipline: "moto",
    series: "MotoGP", team_name: "Prima Pramac Yamaha", number: null,
    note_tr: "2024 WorldSBK şampiyonu; 2026'da MotoGP'ye geçti.",
    note_en: "2024 WorldSBK champion; moved up to MotoGP in 2026.",
    source_url: "https://en.wikipedia.org/wiki/Toprak_Razgatl%C4%B1o%C4%9Flu",
  },
  {
    slug: "can-oncu", name: "Can Öncü", nationality: "TR", discipline: "moto",
    series: "WorldSSP", team_name: "Pata Yamaha Ten Kate Racing", number: 61,
    note_tr: "2026 Supersport Dünya Şampiyonası'nda Yamaha YZF-R9 ile yarış kazandı.",
    note_en: "Won a race in the 2026 Supersport World Championship on the Yamaha YZF-R9.",
    source_url: "https://en.wikipedia.org/wiki/2026_Supersport_World_Championship",
  },
  {
    slug: "deniz-oncu", name: "Deniz Öncü", nationality: "TR", discipline: "moto",
    series: "Moto2", team_name: "Elf Marc VDS Racing", number: null,
    note_tr: "2026 Moto2 sezonunu 17. sırada tamamladı.",
    note_en: "Finished the 2026 Moto2 season 17th overall.",
    source_url: "https://www.cumhuriyet.com.tr/spor/deniz-oncu-moto2-nin-2026-sezonunu-17-sirada-tamamladi-2560469",
  },
  {
    slug: "bahattin-sofuoglu", name: "Bahattin Sofuoğlu", nationality: "TR", discipline: "moto",
    series: "WorldSSP", team_name: "QJMotor Factory Racing", number: null,
    note_tr: "2026'nın son üç ayağında WorldSBK'dan WorldSSP'ye geçerek QJMotor ile yarıştı.",
    note_en: "Moved from WorldSBK to WorldSSP with QJMotor for the last three rounds of 2026.",
    source_url: "https://www.eazi-grip.com/bahattin-sofuoglu-joins-qjmotor-factory-racing-for-the-rest-of-the-worldssp-season/",
  },
  {
    slug: "ayhancan-guven", name: "Ayhancan Güven", nationality: "TR", discipline: "auto",
    series: "FIA WEC · LMGT3", team_name: "Manthey (Porsche)", number: null,
    note_tr: "2025 DTM şampiyonu, Porsche fabrika pilotu. 2026/27'de Formula E'de Fusion ile yarışacağı açıklandı.",
    note_en: "2025 DTM champion and Porsche works driver. Announced for Formula E with Fusion in 2026/27.",
    source_url: "https://www.ntvspor.net/motor-sporlari/ayhancan-guven-kariyerini-dunya-dayaniklilik-sampiyonasinda-surdurecek-414127",
  },
  {
    slug: "cem-bolukbasi", name: "Cem Bölükbaşı", nationality: "TR", discipline: "auto",
    series: "ELMS · LMP2 Pro-Am", team_name: "Vector Sport", number: null,
    note_tr: "2026 European Le Mans Series'in Imola ayağını kazandı.",
    note_en: "Won the Imola round of the 2026 European Le Mans Series.",
    source_url: "https://www.gt-report.com/2026/08/21/cem-bolukbasi-turns-f1-esports-into-elms-breakthrough-100-i-was-the-only-one-with-that-story/",
  },
  {
    slug: "ali-turkkan", name: "Ali Türkkan", nationality: "TR", discipline: "auto",
    series: "FIA Junior WRC", team_name: "Castrol Ford Team Türkiye", number: null,
    note_tr: "Yardımcı pilot Oytun Albayrak ile 2026 FIA Junior WRC şampiyonu.",
    note_en: "2026 FIA Junior WRC champion with co-driver Oytun Albayrak.",
    source_url: "https://en.wikipedia.org/wiki/2026_Junior_WRC_Championship",
  },
  {
    slug: "marc-marquez", name: "Marc Márquez", nationality: "ES", discipline: "moto",
    series: "MotoGP", team_name: "Ducati Lenovo Team", number: null,
    note_tr: "2026 MotoGP dünya şampiyonu; kariyerinin 8. premier sınıf şampiyonluğu. Valencia'daki sezon finali son yarışı oldu.",
    note_en: "2026 MotoGP world champion, his eighth premier-class title. The Valencia finale was his last race.",
    source_url: "https://www.crash.net/motogp/results/1111302/1/valencia-final-2026-motogp-world-championship-standings",
  },
  {
    slug: "nicolo-bulega", name: "Nicolò Bulega", nationality: "IT", discipline: "moto",
    series: "WorldSBK", team_name: "Aruba.it Racing – Ducati", number: null,
    note_tr: "2026 Superbike dünya şampiyonu; şampiyonluğu Cremona'da garantiledi.",
    note_en: "2026 Superbike world champion; sealed the title at Cremona.",
    source_url: "https://www.ducati.com/ww/en/news/nicolo-bulega-and-ducati-are-the-2026-superbike-world-champions",
  },
  {
    slug: "kimi-antonelli", name: "Kimi Antonelli", nationality: "IT", discipline: "auto",
    series: "Formula 1", team_name: "Mercedes", number: null,
    note_tr: "2026 Formula 1 dünya şampiyonu; Mercedes takımlar şampiyonluğunu da kazandı.",
    note_en: "2026 Formula 1 world champion; Mercedes also won the constructors' title.",
    source_url: "https://www.racefans.net/2026/12/06/2026-abu-dhabi-grand-prix-race-result-and-final-championship-points/",
  },
  {
    slug: "max-verstappen", name: "Max Verstappen", nationality: "NL", discipline: "auto",
    series: "Formula 1", team_name: "Red Bull Racing", number: null,
    note_tr: "2026 sezonunu ikinci tamamladı; sezon finali Abu Dabi GP'sini kazandı.",
    note_en: "Runner-up in 2026; won the season-ending Abu Dhabi GP.",
    source_url: "https://www.racefans.net/2026/12/06/2026-abu-dhabi-grand-prix-race-result-and-final-championship-points/",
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

  // Athletes: only if the table exists (migration 004) and only slugs that are not there yet.
  const { rows: [{ ok }] } = await client.query("SELECT to_regclass('athletes') IS NOT NULL AS ok");
  if (ok) {
    let added = 0;
    for (const [i, a] of athletes.entries()) {
      const res = await client.query(
        `INSERT INTO athletes (slug, name, nationality, discipline, series, team_name, number, note_tr, note_en, source_url, checked_on, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (slug) DO NOTHING`,
        [a.slug, a.name, a.nationality, a.discipline, a.series, a.team_name, a.number, a.note_tr, a.note_en, a.source_url, CHECKED_ON, (i + 1) * 10],
      );
      added += res.rowCount;
    }
    console.log(`${added} takip edilen sporcu eklendi (${athletes.length - added} zaten vardı).`);
  }
} finally {
  await client.end();
}
