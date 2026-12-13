-- Newsroom: draft → review → published workflow, who wrote/approved what, review notes,
-- revision history and reusable writing templates.

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'review', 'published')),
  ADD COLUMN IF NOT EXISTS created_by   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_by   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by  TEXT NOT NULL DEFAULT '';

-- Hidden posts written before this change become drafts; is_active keeps meaning "published" for the site.
UPDATE posts SET status = CASE WHEN is_active THEN 'published' ELSE 'draft' END;
CREATE INDEX IF NOT EXISTS posts_status_idx ON posts (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS post_notes (
  id         SERIAL PRIMARY KEY,
  post_id    INTEGER     NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author     TEXT        NOT NULL,
  -- note: a comment; the rest record a step of the workflow (with an optional comment)
  kind       TEXT        NOT NULL CHECK (kind IN ('note', 'created', 'submitted', 'approved', 'rejected', 'published', 'unpublished', 'restored')),
  body       TEXT        NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_notes_post_idx ON post_notes (post_id, created_at DESC);

CREATE TABLE IF NOT EXISTS post_revisions (
  id         SERIAL PRIMARY KEY,
  post_id    INTEGER     NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author     TEXT        NOT NULL,
  data       JSONB       NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_revisions_post_idx ON post_revisions (post_id, created_at DESC);

CREATE TABLE IF NOT EXISTS post_templates (
  id          SERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  description TEXT        NOT NULL DEFAULT '',
  category    TEXT        NOT NULL DEFAULT 'general' CHECK (category IN ('race', 'team', 'academy', 'general')),
  title_tr    TEXT        NOT NULL DEFAULT '',
  title_en    TEXT        NOT NULL DEFAULT '',
  excerpt_tr  TEXT        NOT NULL DEFAULT '',
  excerpt_en  TEXT        NOT NULL DEFAULT '',
  body_tr     TEXT        NOT NULL DEFAULT '',
  body_en     TEXT        NOT NULL DEFAULT '',
  sort_order  INTEGER     NOT NULL DEFAULT 0,
  updated_by  TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Starter templates. Words in [SQUARE BRACKETS] are placeholders: the editor marks them and a post
-- cannot be sent for review or published while one is left. Edit or delete them in the panel.
INSERT INTO post_templates (name, description, category, sort_order, title_tr, title_en, excerpt_tr, excerpt_en, body_tr, body_en)
SELECT * FROM (VALUES
(
  'Yarış raporu', 'Yarış hafta sonunun tam anlatımı: sıralama, yarış, sporcu sözleri ve sıradaki ayak.', 'race', 10,
  $$[PİST]'te [SPORCU] [SIRA]. oldu$$,
  $$[RIDER] finishes [POSITION] at [TRACK]$$,
  $$[ŞAMPİYONA] [AYAK]. ayağında [SPORCU], [SINIF] sınıfında [SIRA]. sırada bitirdi. Takım puan tablosunda [PUAN SIRASI]. sırada.$$,
  $$[RIDER] finished [POSITION] in the [CLASS] class at round [ROUND] of [CHAMPIONSHIP]. The team is [STANDING] in the standings.$$,
  $$[ŞAMPİYONA]'nın [AYAK]. ayağı [TARİH] tarihinde [PİST]'te yapıldı. [HAVA DURUMU / PİST KOŞULLARI].

## Sıralama

[SPORCU], sıralama turlarında [TUR ZAMANI] ile [GRID SIRASI]. sıradan start almaya hak kazandı. [SIRALAMA HAKKINDA KISA NOT].

## Yarış

[STARTTAN BİTİŞE YARIŞIN ÖZETİ: start, önemli anlar, sollamalar, pit, son turlar].

- [SPORCU]: [SIRA]. ([SINIF])
- [SPORCU 2]: [SIRA]. ([SINIF])

> [SPORCUNUN YARIŞ SONRASI SÖZLERİ]

## Sırada ne var?

Şampiyonanın bir sonraki ayağı [TARİH] tarihinde [PİST]'te. Takvimin tamamı için Takvim sayfasına bakabilirsiniz.$$,
  $$Round [ROUND] of [CHAMPIONSHIP] took place at [TRACK] on [DATE]. [WEATHER / TRACK CONDITIONS].

## Qualifying

[RIDER] qualified [GRID POSITION] with a [LAP TIME]. [SHORT NOTE ON QUALIFYING].

## Race

[SUMMARY OF THE RACE FROM START TO FINISH: start, key moments, overtakes, pit stop, final laps].

- [RIDER]: P[POSITION] ([CLASS])
- [RIDER 2]: P[POSITION] ([CLASS])

> [RIDER'S QUOTE AFTER THE RACE]

## What's next

The next round is at [TRACK] on [DATE]. See the Calendar page for the full schedule.$$
),
(
  'Yarış öncesi (hafta sonu ön bakışı)', 'Yarış haftasından önce: pist bilgisi, program, hedefler ve nasıl izlenir.', 'race', 20,
  $$[ŞAMPİYONA] [PİST]'e gidiyor$$,
  $$[CHAMPIONSHIP] heads to [TRACK]$$,
  $$[TARİH] hafta sonu [PİST]'te yapılacak [AYAK]. ayak öncesi takımımızın hedefleri, program ve yayın bilgileri.$$,
  $$Our goals, the schedule and how to follow round [ROUND] at [TRACK] on the weekend of [DATE].$$,
  $$[ŞAMPİYONA]'nın [AYAK]. ayağı [TARİH] hafta sonu [PİST]'te yapılacak.

## Pist

[PİST], [UZUNLUK] metre uzunluğunda ve [VİRAJ SAYISI] virajlı bir pist. [PİSTİN KARAKTERİ: hızlı düzlükler, teknik bölümler, sollama noktaları].

## Hedefimiz

[TAKIMIN VE SPORCULARIN HAFTA SONU HEDEFLERİ].

> [SPORCU VEYA TAKIM MÜDÜRÜNDEN SÖZ]

## Program

- [GÜN] [SAAT]: Serbest antrenman
- [GÜN] [SAAT]: Sıralama
- [GÜN] [SAAT]: Yarış

Saatler Türkiye saatidir. Yarışı [YAYIN KANALI / CANLI YAYIN] üzerinden izleyebilirsiniz.$$,
  $$Round [ROUND] of [CHAMPIONSHIP] takes place at [TRACK] on the weekend of [DATE].

## The track

[TRACK] is [LENGTH] metres long with [TURNS] turns. [CHARACTER OF THE TRACK: fast straights, technical sections, overtaking spots].

## Our goal

[THE TEAM'S AND RIDERS' GOALS FOR THE WEEKEND].

> [QUOTE FROM A RIDER OR THE TEAM MANAGER]

## Schedule

- [DAY] [TIME]: Free practice
- [DAY] [TIME]: Qualifying
- [DAY] [TIME]: Race

Times are Turkish time. You can watch on [BROADCAST / LIVE STREAM].$$
),
(
  'Hızlı sonuç', 'Yarıştan hemen sonra yayınlanacak kısa haber; ayrıntılı rapor sonra gelir.', 'race', 30,
  $$[PİST]: [SPORCU] [SIRA]. sırada$$,
  $$[TRACK]: [RIDER] finishes [POSITION]$$,
  $$[PİST]'teki [SINIF] yarışında [SPORCU] [SIRA]. oldu. Ayrıntılı rapor yakında.$$,
  $$[RIDER] finished [POSITION] in the [CLASS] race at [TRACK]. Full report to follow.$$,
  $$[SPORCU], [TARİH] tarihinde [PİST]'te koşulan [SINIF] yarışını [SIRA]. sırada tamamladı. [TEK CÜMLELİK YARIŞ ÖZETİ].

Yarışın ayrıntılı raporunu kısa süre içinde paylaşacağız. Tüm sonuçlar Sonuçlar sayfasında.$$,
  $$[RIDER] finished the [CLASS] race at [TRACK] on [DATE] in [POSITION]. [ONE-SENTENCE SUMMARY OF THE RACE].

We will share the full race report shortly. All results are on the Results page.$$
),
(
  'Pist günü duyurusu', 'Pist günü etkinliğini duyurur: tarih, kimler katılabilir, ücret, kayıt.', 'general', 40,
  $$[PİST]'te pist günü: [TARİH]$$,
  $$Track day at [TRACK]: [DATE]$$,
  $$[TARİH] tarihinde [PİST]'te pist günü düzenliyoruz. Kontenjan [KONTENJAN] kişi; kayıtlar açıldı.$$,
  $$We are holding a track day at [TRACK] on [DATE]. [CAPACITY] places; registration is open.$$,
  $$[TARİH] tarihinde [PİST]'te motosiklet ve otomobil sürücülerine açık bir pist günü düzenliyoruz.

## Kimler katılabilir?

[KATILIM KOŞULLARI: ehliyet, araç, ekipman, deneyim seviyesi].

## Program

- [SAAT]: Kayıt ve teknik kontrol
- [SAAT]: Güvenlik brifingi
- [SAAT]: Pist seansları
- [SAAT]: Kapanış

## Ücret ve kayıt

Katılım ücreti [ÜCRET]. Kontenjan [KONTENJAN] kişi ile sınırlı. Kayıt için etkinlik sayfasındaki formu doldurabilirsiniz.

Sorularınız için İletişim sayfasından bize yazabilirsiniz.$$,
  $$We are holding a track day for motorcycle and car drivers at [TRACK] on [DATE].

## Who can take part?

[REQUIREMENTS: licence, vehicle, gear, experience level].

## Schedule

- [TIME]: Registration and technical check
- [TIME]: Safety briefing
- [TIME]: Track sessions
- [TIME]: Close

## Price and registration

The fee is [PRICE]. Places are limited to [CAPACITY]. Register with the form on the event page.

Questions? Write to us from the Contact page.$$
),
(
  'Akademi kayıtları açıldı', 'Yeni akademi dönemi: program, yaş grupları, tarihler ve başvuru.', 'academy', 50,
  $$Akademide yeni dönem kayıtları başladı$$,
  $$Academy registration is open for the new term$$,
  $$[DÖNEM] dönemi akademi programımız [BAŞLANGIÇ TARİHİ] tarihinde başlıyor. Kontenjan sınırlı.$$,
  $$Our academy programme for [TERM] starts on [START DATE]. Places are limited.$$,
  $$Sürüş akademimizin [DÖNEM] dönemi [BAŞLANGIÇ TARİHİ] tarihinde başlıyor.

## Program

[PROGRAMIN İÇERİĞİ: teorik dersler, pist eğitimi, fiziksel hazırlık, veri analizi].

## Kimler için?

- [YAŞ GRUBU / SEVİYE 1]
- [YAŞ GRUBU / SEVİYE 2]

## Eğitmenler

[EĞİTMENLER VE DENEYİMLERİ].

## Başvuru

Başvurular [SON BAŞVURU TARİHİ] tarihine kadar açık. Ayrıntılar ve başvuru için Akademi sayfasına göz atın.$$,
  $$The [TERM] term of our driving academy starts on [START DATE].

## The programme

[CONTENT: theory, track training, physical preparation, data analysis].

## Who is it for?

- [AGE GROUP / LEVEL 1]
- [AGE GROUP / LEVEL 2]

## Coaches

[COACHES AND THEIR EXPERIENCE].

## Applying

Applications are open until [DEADLINE]. See the Academy page for details and to apply.$$
),
(
  'Yeni sponsor / iş birliği', 'Yeni bir sponsoru ya da iş birliğini duyurur.', 'team', 60,
  $$[SPONSOR] ile yeni iş birliği$$,
  $$New partnership with [SPONSOR]$$,
  $$[SPONSOR], [SEZON] sezonunda takımımızın [SPONSORLUK TÜRÜ] oldu.$$,
  $$[SPONSOR] joins the team as [PARTNERSHIP TYPE] for the [SEASON] season.$$,
  $$[SPONSOR], [SEZON] sezonu boyunca Late Breaker'ın [SPONSORLUK TÜRÜ] olacak.

[SPONSOR HAKKINDA KISA BİLGİ].

## İş birliğinin kapsamı

[KAPSAM: araç ve tulum görünürlüğü, etkinlikler, içerik, ürün desteği].

> [TAKIMDAN SÖZ]

> [SPONSORDAN SÖZ]

Desteği için [SPONSOR]'a teşekkür ederiz. Sponsorluk fırsatları için Sponsorluk sayfasına göz atabilirsiniz.$$,
  $$[SPONSOR] will be Late Breaker's [PARTNERSHIP TYPE] throughout the [SEASON] season.

[SHORT INFO ABOUT THE SPONSOR].

## What the partnership covers

[SCOPE: branding on bikes and suits, events, content, product support].

> [QUOTE FROM THE TEAM]

> [QUOTE FROM THE SPONSOR]

We thank [SPONSOR] for their support. See the Sponsorship page for partnership opportunities.$$
),
(
  'Takıma yeni sporcu', 'Kadroya katılan sporcuyu tanıtır.', 'team', 70,
  $$[SPORCU] takımımıza katıldı$$,
  $$[RIDER] joins the team$$,
  $$[SPORCU], [SEZON] sezonunda [SINIF] sınıfında takımımız adına yarışacak.$$,
  $$[RIDER] will race for us in the [CLASS] class in [SEASON].$$,
  $$[SPORCU], [SEZON] sezonunda [SINIF] sınıfında Late Breaker adına yarışacak.

## Kimdir?

[SPORCUNUN GEÇMİŞİ: yaşı, nereli olduğu, yarışa başlaması, önemli sonuçları].

## Hedefler

[SEZON HEDEFLERİ].

> [SPORCUNUN SÖZLERİ]

[SPORCU]'nun profiline Takım sayfasından ulaşabilirsiniz.$$,
  $$[RIDER] will race for Late Breaker in the [CLASS] class in [SEASON].

## Who is [RIDER]?

[BACKGROUND: age, home town, how they started racing, key results].

## Goals

[GOALS FOR THE SEASON].

> [QUOTE FROM THE RIDER]

You can find [RIDER]'s profile on the Team page.$$
),
(
  'Etkinlik sonrası özet', 'Pist günü, eğitim ya da organizasyonun ardından teşekkür ve özet.', 'general', 80,
  $$[ETKİNLİK] geride kaldı$$,
  $$[EVENT]: thank you$$,
  $$[TARİH] tarihinde [PİST]'te düzenlediğimiz [ETKİNLİK], [KATILIMCI SAYISI] katılımcıyla tamamlandı.$$,
  $$[EVENT] at [TRACK] on [DATE] ended with [NUMBER] participants.$$,
  $$[TARİH] tarihinde [PİST]'te düzenlediğimiz [ETKİNLİK], [KATILIMCI SAYISI] katılımcıyla tamamlandı.

[GÜNÜN ÖZETİ: hava, seanslar, öne çıkan anlar].

Katılan herkese, gönüllülere ve destekleri için [TEŞEKKÜR EDİLECEKLER]'e teşekkür ederiz. Günün fotoğrafları Galeri sayfasında.

Bir sonraki etkinlik [TARİH] tarihinde. Takvim sayfasından kaydınızı yapabilirsiniz.$$,
  $$[EVENT] at [TRACK] on [DATE] ended with [NUMBER] participants.

[SUMMARY OF THE DAY: weather, sessions, highlights].

Thank you to everyone who took part, to our volunteers and to [WHO TO THANK] for their support. Photos from the day are in the Gallery.

The next event is on [DATE]. You can register from the Calendar page.$$
)
) AS t(name, description, category, sort_order, title_tr, title_en, excerpt_tr, excerpt_en, body_tr, body_en)
WHERE NOT EXISTS (SELECT 1 FROM post_templates);
