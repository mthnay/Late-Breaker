-- Content that used to live in the code (src/content/series.ts, quiz.ts, legal.ts), now edited in the panel.
-- series:         the racing series in the series bar, /series and the Turkish athletes page.
--                 live_path set = the series has its own section (e.g. /f1); empty = "coming soon" page.
--                 match_words find an athlete's series in its free-text "series" field.
-- quiz_drivers:   results of the "Which F1 driver are you?" quiz. driver_id is the Jolpica driver id
--                 (links to /f1/drivers/<id> and is what the visitor's browser remembers).
--                 profile = trait points, e.g. {"attack": 3, "grit": 2}.
-- quiz_questions: answers = [{"tr": "...", "en": "...", "points": {"cool": 2}}, ...].
-- legal_docs:     privacy notice and cookie policy. {company}, {address} and {email} are filled from the
--                 settings; a [[ ... ]] part is left out when a value inside it is empty.
--                 Body: "## Heading" starts a section, "- " lines are a list, other blocks are paragraphs.
CREATE TABLE IF NOT EXISTS series (
  id            SERIAL PRIMARY KEY,
  slug          TEXT        NOT NULL UNIQUE,
  sort_order    INTEGER     NOT NULL DEFAULT 0,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  name_tr       TEXT        NOT NULL DEFAULT '',
  name_en       TEXT        NOT NULL DEFAULT '',
  short_name    TEXT        NOT NULL DEFAULT '',
  color         TEXT        NOT NULL DEFAULT '#e10600',
  live_path     TEXT        NOT NULL DEFAULT '',
  match_words   TEXT[]      NOT NULL DEFAULT '{}',
  blurb_tr      TEXT        NOT NULL DEFAULT '',
  blurb_en      TEXT        NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quiz_drivers (
  id            SERIAL PRIMARY KEY,
  driver_id     TEXT        NOT NULL UNIQUE,
  sort_order    INTEGER     NOT NULL DEFAULT 0,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  name          TEXT        NOT NULL DEFAULT '',
  team          TEXT        NOT NULL DEFAULT '',
  profile       JSONB       NOT NULL DEFAULT '{}',
  blurb_tr      TEXT        NOT NULL DEFAULT '',
  blurb_en      TEXT        NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id            SERIAL PRIMARY KEY,
  sort_order    INTEGER     NOT NULL DEFAULT 0,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  question_tr   TEXT        NOT NULL DEFAULT '',
  question_en   TEXT        NOT NULL DEFAULT '',
  answers       JSONB       NOT NULL DEFAULT '[]',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS legal_docs (
  kind          TEXT        PRIMARY KEY CHECK (kind IN ('privacy', 'cookies')),
  title_tr      TEXT        NOT NULL DEFAULT '',
  title_en      TEXT        NOT NULL DEFAULT '',
  intro_tr      TEXT        NOT NULL DEFAULT '',
  intro_en      TEXT        NOT NULL DEFAULT '',
  body_tr       TEXT        NOT NULL DEFAULT '',
  body_en       TEXT        NOT NULL DEFAULT '',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Starting content, as it was in the code (December 2026).
INSERT INTO series (slug, sort_order, name_tr, name_en, short_name, color, live_path, match_words, blurb_tr, blurb_en) VALUES
  ($lb$f1$lb$, 10, $lb$Formula 1$lb$, $lb$Formula 1$lb$, $lb$F1$lb$, $lb$#e10600$lb$, $lb$/f1$lb$, ARRAY[$lb$formula 1$lb$, $lb$f1$lb$]::TEXT[], $lb$Takvim, sonuçlar, pilotlar, pistler ve yarış haftası: F1 bölümü yayında.$lb$, $lb$Calendar, results, drivers, circuits and the race weekend: the F1 section is live.$lb$),
  ($lb$rally$lb$, 20, $lb$Ralli$lb$, $lb$Rally$lb$, $lb$WRC$lb$, $lb$#f5b400$lb$, $lb$$lb$, ARRAY[$lb$ralli$lb$, $lb$rally$lb$, $lb$wrc$lb$, $lb$wrc2$lb$, $lb$wrc3$lb$]::TEXT[], $lb$Dünya Ralli Şampiyonası (WRC) ve Türkiye Ralli Şampiyonası: etaplar, sonuçlar ve Türk pilotlar.$lb$, $lb$The World Rally Championship (WRC) and the Turkish Rally Championship: stages, results and Turkish crews.$lb$),
  ($lb$motogp$lb$, 30, $lb$MotoGP$lb$, $lb$MotoGP$lb$, $lb$MotoGP$lb$, $lb$#c8102e$lb$, $lb$$lb$, ARRAY[$lb$motogp$lb$]::TEXT[], $lb$Motosiklet yarışlarının zirvesi: takvim, puan durumu ve sporcu sayfaları.$lb$, $lb$The top class of motorcycle racing: calendar, standings and rider pages.$lb$),
  ($lb$moto2$lb$, 40, $lb$Moto2$lb$, $lb$Moto2$lb$, $lb$Moto2$lb$, $lb$#5b6cff$lb$, $lb$$lb$, ARRAY[$lb$moto2$lb$]::TEXT[], $lb$MotoGP'ye giden yolun son basamağı; genç Türk sporcuları da burada takip edeceğiz.$lb$, $lb$The last step on the road to MotoGP, where we will follow young Turkish riders too.$lb$),
  ($lb$worldsbk$lb$, 50, $lb$Superbike (WorldSBK)$lb$, $lb$Superbike (WorldSBK)$lb$, $lb$WSBK$lb$, $lb$#00a3e0$lb$, $lb$$lb$, ARRAY[$lb$worldsbk$lb$, $lb$superbike$lb$, $lb$supersport$lb$, $lb$wsbk$lb$, $lb$wssp$lb$]::TEXT[], $lb$Superbike ve Supersport dünya şampiyonaları: Türk sporcuların güçlü olduğu seriler.$lb$, $lb$The Superbike and Supersport world championships, where Turkish riders are strong.$lb$),
  ($lb$karting$lb$, 60, $lb$Karting$lb$, $lb$Karting$lb$, $lb$Kart$lb$, $lb$#22c55e$lb$, $lb$$lb$, ARRAY[$lb$karting$lb$, $lb$kart$lb$]::TEXT[], $lb$Her şeyin başladığı yer: Türkiye karting şampiyonası ve geleceğin pilotları.$lb$, $lb$Where it all starts: the Turkish karting championship and the drivers of the future.$lb$)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO quiz_drivers (driver_id, sort_order, name, team, profile, blurb_tr, blurb_en) VALUES
  ($lb$max_verstappen$lb$, 10, $lb$Max Verstappen$lb$, $lb$red_bull$lb$, $lb${"attack":3,"grit":2,"cool":1}$lb$::JSONB, $lb$Boşluk gördüğün an oradasın. Kazanmak için geldin, ikincilik sana teselli gibi gelir. Yağmur mu yağıyor? Daha iyi.$lb$, $lb$If there's a gap, you're already in it. You came to win and second place feels like a consolation prize. Rain? Even better.$lb$),
  ($lb$hamilton$lb$, 20, $lb$Lewis Hamilton$lb$, $lb$ferrari$lb$, $lb${"craft":2,"flair":2,"grit":2}$lb$::JSONB, $lb$Yılların tecrübesi ve kendine has bir tarz. Lastiği son tura kadar yaşatırsın, pistin dışında da sahnede olmayı bilirsin.$lb$, $lb$Years of know-how with a style all your own. You make the tyres last to the final lap and you own the stage off the track too.$lb$),
  ($lb$leclerc$lb$, 30, $lb$Charles Leclerc$lb$, $lb$ferrari$lb$, $lb${"attack":2,"flair":2,"grit":1}$lb$::JSONB, $lb$Tek tur hızı sende. Cumartesi herkesi şaşırtırsın, kalbin yarışla birlikte atar; tutkulu ve biraz da romantiksin.$lb$, $lb$One-lap pace is your thing. You stun everyone on Saturday and race with your heart — passionate, and a bit of a romantic.$lb$),
  ($lb$norris$lb$, 40, $lb$Lando Norris$lb$, $lb$mclaren$lb$, $lb${"flair":3,"fresh":1,"attack":1}$lb$::JSONB, $lb$Garajın neşesi sensin. Kaskın kadar esprilerin de renkli; ama vizör inince ciddiyet başlar.$lb$, $lb$You're the life of the garage. Your jokes are as colourful as your helmet, but once the visor drops it's all business.$lb$),
  ($lb$piastri$lb$, 50, $lb$Oscar Piastri$lb$, $lb$mclaren$lb$, $lb${"cool":3,"craft":1}$lb$::JSONB, $lb$Telsizde sesin hiç yükselmez. Baskı altında daha da sakinleşirsin; herkes heyecanlanırken sen işini yaparsın.$lb$, $lb$Your voice never rises on the radio. Pressure only makes you calmer; while everyone else gets excited, you just get on with it.$lb$),
  ($lb$russell$lb$, 60, $lb$George Russell$lb$, $lb$mercedes$lb$, $lb${"craft":3,"cool":1}$lb$::JSONB, $lb$Her şeyi planlarsın: veri, strateji, lastik penceresi. Sıralamada kusursuz turu bulur, yarışı satranç gibi oynarsın.$lb$, $lb$You plan everything: data, strategy, the tyre window. You find the perfect qualifying lap and play the race like chess.$lb$),
  ($lb$alonso$lb$, 70, $lb$Fernando Alonso$lb$, $lb$aston_martin$lb$, $lb${"craft":2,"grit":3}$lb$::JSONB, $lb$Asla pes etmezsin. Her aracı olduğundan hızlı gösterirsin, son tura kadar bir numara saklarsın. Tecrübe senin süper gücün.$lb$, $lb$You never give up. You make any car look faster than it is and keep a trick up your sleeve until the last lap. Experience is your superpower.$lb$),
  ($lb$antonelli$lb$, 80, $lb$Kimi Antonelli$lb$, $lb$mercedes$lb$, $lb${"fresh":3,"attack":1}$lb$::JSONB, $lb$Genç, aç ve korkusuzsun. Her hafta sonu yeni bir şey öğrenir, bir sonrakinde daha hızlı dönersin. Gelecek senin.$lb$, $lb$Young, hungry and fearless. You learn something every weekend and come back faster the next. The future is yours.$lb$)
ON CONFLICT (driver_id) DO NOTHING;

INSERT INTO quiz_questions (sort_order, question_tr, question_en, answers)
SELECT * FROM (VALUES
  (10, $lb$Yarış startında ışıklar sönüyor. İlk virajda ne yaparsın?$lb$, $lb$The lights go out. What do you do at turn one?$lb$, $lb$[{"tr":"İçeriden dalarım, yer varsa benimdir","en":"Dive down the inside — if there's room, it's mine","points":{"attack":2,"grit":1}},{"tr":"Temiz geçerim, yarış uzun","en":"Keep it clean, it's a long race","points":{"cool":2,"craft":1}},{"tr":"Dışarıdan cesur bir manevra, herkes konuşsun","en":"A bold move round the outside, give them something to talk about","points":{"flair":2,"attack":1}},{"tr":"Öndekileri izler, hatalarını beklerim","en":"Watch the cars ahead and wait for a mistake","points":{"craft":2,"grit":1}}]$lb$::JSONB),
  (20, $lb$Mühendisin telsizden 'Plan B' diyor. Tepkin?$lb$, $lb$Your engineer says 'Plan B' on the radio. Your reaction?$lb$, $lb$[{"tr":"'Anlaşıldı.' Başka söze gerek yok","en":"'Copy.' Nothing more to say","points":{"cool":3}},{"tr":"Plan B'yi zaten ben önermiştim","en":"I suggested Plan B in the first place","points":{"craft":2,"grit":1}},{"tr":"'Plan A'ya ne oldu?!' diye bağırırım","en":"Shout 'What happened to Plan A?!'","points":{"attack":1,"flair":2}},{"tr":"Heyecanlanırım, yeni bir şey denemek güzel","en":"Get excited — trying something new is fun","points":{"fresh":2,"flair":1}}]$lb$::JSONB),
  (30, $lb$Yarışsız bir hafta sonu. Ne yaparsın?$lb$, $lb$A weekend without a race. What do you do?$lb$, $lb$[{"tr":"Simülatöre otururum, tur atmaya devam","en":"Jump in the simulator and keep lapping","points":{"attack":1,"grit":2}},{"tr":"Yayın açar, oyun oynar, takipçilerle takılırım","en":"Go live, play games, hang out with followers","points":{"flair":3}},{"tr":"Verileri baştan inceler, not alırım","en":"Go through the data again and take notes","points":{"craft":3}},{"tr":"Sessiz bir yere kaçar, şarj olurum","en":"Escape somewhere quiet and recharge","points":{"cool":2,"fresh":1}}]$lb$::JSONB),
  (40, $lb$Yağmur başladı, pist kayganlaşıyor.$lb$, $lb$It starts raining and the track gets slippery.$lb$, $lb$[{"tr":"Harika! Fark yaratma zamanı","en":"Brilliant! Time to make a difference","points":{"attack":2,"grit":1}},{"tr":"Lastik değişimini herkesten önce isterim","en":"Call for the tyre change before anyone else","points":{"craft":2,"cool":1}},{"tr":"Sakin kalır, aracı pistte tutarım","en":"Stay calm and keep it on the island","points":{"cool":2,"grit":1}},{"tr":"Daha önce hiç yağmurda yarışmadım ama öğrenirim","en":"Never raced in the wet, but I'll learn fast","points":{"fresh":3}}]$lb$::JSONB),
  (50, $lb$Kaskının tasarımı nasıl?$lb$, $lb$What's your helmet design like?$lb$, $lb$[{"tr":"Her yarışa özel, rengârenk","en":"A new colourful one for every race","points":{"flair":3}},{"tr":"Yıllardır aynı, imza gibi","en":"The same for years, like a signature","points":{"grit":2,"craft":1}},{"tr":"Sade ve şık, dikkat dağıtmasın","en":"Simple and clean, no distractions","points":{"cool":2,"craft":1}},{"tr":"Karting günlerimden kalma bir detay var","en":"It still has a detail from my karting days","points":{"fresh":2,"attack":1}}]$lb$::JSONB),
  (60, $lb$Son tur, öndeki araçla aranda 0,4 saniye var.$lb$, $lb$Last lap, 0.4 seconds behind the car ahead.$lb$, $lb$[{"tr":"Her şeyi ortaya koyar, son virajda denerim","en":"Go all in and try it at the final corner","points":{"attack":3}},{"tr":"Lastikleri bunun için saklamıştım zaten","en":"I saved my tyres for exactly this","points":{"craft":2,"grit":1}},{"tr":"Riske girmem, puanlar önemli","en":"No risks, the points matter","points":{"cool":3}},{"tr":"Pes etmem; geçemesem de son metreye kadar zorlarım","en":"Never give up — even if I can't pass, I push to the line","points":{"grit":2,"fresh":1}}]$lb$::JSONB)
) AS v (sort_order, question_tr, question_en, answers)
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions);

INSERT INTO legal_docs (kind, title_tr, title_en, intro_tr, intro_en, body_tr, body_en) VALUES
  ($lb$privacy$lb$, $lb$KVKK Aydınlatma Metni$lb$, $lb$Privacy Notice$lb$, $lb$Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi uyarınca, web sitemiz üzerinden paylaştığınız kişisel verilerin nasıl işlendiği hakkında sizi bilgilendirmek amacıyla hazırlanmıştır.$lb$, $lb$This notice explains how we process the personal data you share through our website, in line with the Turkish Personal Data Protection Law No. 6698 ("KVKK").$lb$,
   $lb$## 1. Veri sorumlusu

Kişisel verileriniz, veri sorumlusu sıfatıyla {company}[[ ({address})]] tarafından işlenmektedir.

## 2. İşlenen kişisel veriler

- Kimlik ve iletişim bilgileri: ad soyad, e-posta adresi, telefon numarası (isteğe bağlı), kulüp veya şirket adı
- Talep bilgileri: talep konusu (program, sponsorluk, basın vb.), araç ve sürüş deneyimi bilgisi (isteğe bağlı), mesajınız
- İşlem güvenliği bilgileri: IP adresi, talebin gönderildiği tarih ve saat
- Bülten aboneliği: e-posta adresiniz, dil tercihiniz, abonelik ve onay tarihi (yalnızca bültene kendiniz kaydolursanız)
- Etkinlik kaydı: ad soyad, e-posta, telefon, araç bilgisi, pist deneyimi, acil durumda aranacak kişinin adı ve telefonu, notunuz, ödeme durumu ve tutarı (yalnızca online kayıt olursanız)

## 3. İşleme amaçları

- Talebinizi değerlendirmek, size dönüş yapmak ve teklif hazırlamak
- Sizinle iletişim kurmak ve görüşme sürecini yürütmek
- Açık rızanızla abone olduysanız; yarış takvimi, sonuçlar ve etkinlik duyurularını içeren bülteni göndermek
- Etkinlik kaydınızı almak, kontenjanı yönetmek, havale/EFT ödemenizi eşleştirmek, size kayıt durumunuzla ilgili e-posta göndermek ve etkinlik sırasında acil bir durumda yakınınıza ulaşmak
- Web sitesinin ve form altyapısının güvenliğini sağlamak, kötüye kullanımı önlemek
- Mevzuattan kaynaklanan yükümlülükleri yerine getirmek

## 4. Toplama yöntemi ve hukuki sebepler

Kişisel verileriniz, web sitemizdeki iletişim formu aracılığıyla elektronik ortamda, doğrudan sizden toplanmaktadır.

Verileriniz KVKK'nın 5. maddesinin 2. fıkrasında yer alan; bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (c bendi), veri sorumlusunun hukuki yükümlülüğünü yerine getirebilmesi (ç bendi) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla veri sorumlusunun meşru menfaatleri (f bendi) hukuki sebeplerine dayanılarak işlenmektedir.

Bülten aboneliği için e-posta adresiniz yalnızca açık rızanıza (KVKK m. 5/1) dayanılarak işlenir. Abonelik, adresinize gönderilen onay e-postasındaki bağlantıyla onaylandığında başlar; 7 gün içinde onaylanmayan kayıtlar silinir. Rızanızı her bültendeki kişisel bağlantıyla dilediğiniz an geri alabilirsiniz; bu durumda adresiniz listeden silinir.

## 5. Aktarım

Kişisel verileriniz, yukarıdaki amaçlarla sınırlı olarak; web sitesinin barındırıldığı sunucu hizmeti sağlayıcısına ve bildirim e-postalarının iletildiği e-posta hizmet sağlayıcısına, ayrıca yasal bir talep olması halinde yetkili kamu kurum ve kuruluşlarına aktarılabilir. Verileriniz bunların dışında üçüncü kişilerle paylaşılmaz; abone olduğunuz bülten dışında pazarlama amacıyla kullanılmaz.

## 6. Saklama süresi

Kişisel verileriniz, işleme amacının gerektirdiği süre ve ilgili mevzuatta öngörülen süreler boyunca saklanır; sürenin sona ermesiyle silinir, yok edilir veya anonim hale getirilir.

## 7. Haklarınız

KVKK'nın 11. maddesi uyarınca veri sorumlusuna başvurarak:

- Kişisel verilerinizin işlenip işlenmediğini öğrenme,
- İşlenmişse buna ilişkin bilgi talep etme,
- İşlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme,
- Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,
- Eksik veya yanlış işlenmişse düzeltilmesini isteme,
- KVKK'nın 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,
- Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,
- Münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,
- Kanuna aykırı işlenmesi sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.

## 8. Başvuru

Haklarınıza ilişkin taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak[[ {email} adresine e-posta göndererek veya]] yazılı olarak[[ {address} adresine]] iletebilirsiniz. Başvurunuz en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.$lb$,
   $lb$## 1. Data controller

Your personal data is processed by {company}[[ ({address})]] as the data controller.

## 2. Data we process

- Identity and contact details: full name, email address, phone number (optional), club or company name
- Request details: topic of your request (programme, sponsorship, press, etc.), vehicle and riding/driving experience (optional), your message
- Security data: IP address, date and time of the request
- Newsletter: your email address, language, sign-up and confirmation dates (only if you subscribe yourself)
- Event registration: full name, email, phone, vehicle, track experience, the name and phone of your emergency contact, your note, payment status and amount (only if you register online)

## 3. Purposes

- Reviewing your request, getting back to you and preparing a quote
- Communicating with you during the process
- If you subscribed with your consent, sending the newsletter with the race calendar, results and event announcements
- Taking your event registration, managing places, matching your bank transfer, emailing you about your registration and reaching your emergency contact if something happens at the event
- Keeping the website and its forms secure and preventing abuse
- Complying with legal obligations

## 4. Collection method and legal basis

Your data is collected electronically, directly from you, through the contact form on our website.

It is processed under Article 5(2) of the KVKK: where it is directly necessary for entering into or performing a contract (c), to comply with a legal obligation (ç), and for our legitimate interests provided this does not harm your fundamental rights and freedoms (f).

Your email address is processed for the newsletter only on the basis of your explicit consent (KVKK Art. 5(1)). The subscription starts only once you confirm it with the link in the confirmation e-mail; sign-ups not confirmed within 7 days are deleted. You can withdraw it at any time with the personal link in every newsletter; your address is then deleted from the list.

## 5. Transfers

Limited to the purposes above, your data may be shared with our hosting provider and email service provider, and with competent public authorities where legally required. It is not shared with other third parties or used for marketing, apart from the newsletter you subscribed to.

## 6. Retention

We keep your data only for as long as the purpose requires and for any period required by law, after which it is deleted, destroyed or anonymised.

## 7. Your rights

Under Article 11 of the KVKK you have the right to:

- learn whether your personal data is processed, and request information about it,
- learn the purpose of processing and whether it is used accordingly,
- know the third parties in Turkey or abroad to whom it is transferred,
- request correction of incomplete or inaccurate data,
- request deletion or destruction under the conditions of Article 7,
- request that corrections or deletions be notified to third parties the data was transferred to,
- object to a result against you arising solely from automated analysis,
- claim compensation for damages caused by unlawful processing.

## 8. Contact

You can send requests about your rights[[ by email to {email} or]] in writing[[ to {address}]]. We respond free of charge within 30 days at the latest.$lb$),
  ($lb$cookies$lb$, $lb$Çerez Politikası$lb$, $lb$Cookie Policy$lb$, $lb${company} olarak web sitemizde yalnızca sitenin çalışması için gerekli olan çerezleri kullanıyoruz. Analiz, reklam veya takip amaçlı çerez kullanmıyoruz.$lb$, $lb$At {company} we only use cookies that are necessary for the website to work. We do not use analytics, advertising or tracking cookies.$lb$,
   $lb$## Kullandığımız çerezler

- NEXT_LOCALE: Seçtiğiniz dili (Türkçe/İngilizce) hatırlar. Süresi: 1 yıl. Yalnızca dil değiştirdiğinizde oluşturulur.
- lb_admin: Yalnızca site yöneticisinin yönetim paneline girişini sürdürür. Ziyaretçiler için oluşturulmaz. Süresi: 12 saat.

## Tarayıcıda saklanan tercihler

- Saat dilimi (Türkiye saati / kendi saatiniz) tercihiniz, yalnızca siz değiştirdiğinizde tarayıcınızın yerel depolamasında tutulur ve sunucuya gönderilmez.
- Haberlerdeki videolar, siz oynat düğmesine basana kadar yüklenmez; YouTube videoları gizlilik odaklı youtube-nocookie.com adresinden açılır.
- F1 sayfasındaki takvim, puan durumu ve haber başlıkları dış kaynaklardan sitenin sunucusu tarafından alınır; tarayıcınız bu kaynaklara bağlanmaz ve onlara hiçbir ziyaretçi bilgisi gönderilmez. Bir haber başlığına tıkladığınızda ilgili yayıncının sitesine geçersiniz.
- Ziyaret istatistikleri çerez kullanılmadan tutulur: her sayfa görüntülemesinde yalnızca sayfa adresi, geldiğiniz sitenin adı ve cihaz türü (telefon/tablet/bilgisayar) günlük toplamlara eklenir. IP adresiniz kaydedilmez, size bir kimlik verilmez ve tarayıcınızda hiçbir şey saklanmaz. Tarayıcınızda "takip etme" (Do Not Track / GPC) açıksa hiç sayılmazsınız.

## Çerezleri yönetme

Bu çerezler zorunlu nitelikte olduğundan ayrıca onayınız alınmaz. Dilerseniz tarayıcı ayarlarınızdan çerezleri silebilir veya engelleyebilirsiniz; bu durumda dil tercihiniz hatırlanmaz.$lb$,
   $lb$## Cookies we use

- NEXT_LOCALE: Remembers your language (Turkish/English). Duration: 1 year. Only set when you switch language.
- lb_admin: Keeps the site administrator signed in to the admin panel. Never set for visitors. Duration: 12 hours.

## Preferences stored in your browser

- Your time zone (Turkey time / your own) choice is kept in your browser's local storage only when you change it, and is never sent to the server.
- Videos in news posts are not loaded until you press play; YouTube videos open from the privacy-enhanced youtube-nocookie.com.
- Calendars, standings and headlines on the F1 page are fetched by the site's server; your browser does not connect to those sources and no visitor data is sent to them. Clicking a headline takes you to the publisher's site.
- Visit statistics are kept without cookies: each page view only adds the page address, the name of the site you came from and your device type (phone/tablet/computer) to daily totals. Your IP address is not stored, you are given no identifier and nothing is saved in your browser. If your browser sends Do Not Track or GPC, you are not counted at all.

## Managing cookies

As these cookies are strictly necessary, we do not ask for separate consent. You can delete or block cookies in your browser settings; your language preference will then not be remembered.$lb$)
ON CONFLICT (kind) DO NOTHING;

