# Late Breaker — Motor Sporları Sitesi

Otomobil yarış takımı, akademi / pist günleri ve organizasyonlar için iki dilli (TR / EN) site, API ve yönetim paneli.

> **Şimdilik yalnızca otomobil / F1.** Motosiklet bölümleri `src/lib/features.ts` içindeki `MOTO_ENABLED = false` ile kapalıdır: Sporcular (`/riders`, MotoGP) sayfası ve paneli, F1 sayfasındaki MotoGP sekmesi ve MotoGP haber kaynakları gizlenir; branşı motosiklet olan etkinlik, sonuç, takım sporcusu ve takip edilen sporcular sitede gösterilmez (veritabanında ve panel listelerinde kalır); panel formları yalnızca otomobili sunar. `014_cars_only.sql` iki örnek motosiklet programını gizler. Geri açmak için değeri `true` yapıp yeniden derleyin; metinleri ve ana sayfa sahnesini de güncellemek gerekir (eski hâlleri git geçmişindedir). Aşağıda MotoGP / Sporcular ile ilgili anlatılanlar bu anahtar açıkken geçerlidir.
**Next.js 16 · Tailwind CSS 4 · TypeScript · PostgreSQL**

- Koyu yarış teması: büyük italik başlıklar, hız çizgileri, kendini çizen pist animasyonu, canlı geri sayım, kayan sonuç ve sponsor şeritleri, kaydırınca beliren bölümler. `prefers-reduced-motion` açık olan ziyaretçilerde animasyonlar kapanır.
- Hareketli simgeler (`src/components/icons.tsx`): oklar üzerine gelince ileri kayar, bayrak dalgalanır, kopyala/onay işareti kendini çizer, canlı nokta yanıp söner. Mobil menü daire şeklinde açılıp kapanır, galeri büyütücü yumuşakça açılır ve fotoğraflar yönüne göre kayar, açılır kutular (details) yükseklik animasyonuyla açılır. Üst menü aşağı kaydırınca gizlenir, yukarı kaydırınca geri gelir; uzun sayfalarda ilerlemeyi gösteren halkalı "Başa dön" düğmesi çıkar. Bu efektlerin hepsi hareketi azaltma ayarında kapanır.
- **Takvim** (yarış, pist günü, eğitim) ve **sonuçlar** panelden girilir; **puan durumu**, sporcu istatistikleri ve ana sayfadaki rakamlar girilen sonuçlardan otomatik hesaplanır.
- **Yarış hafta sonu**: her etkinliğe seans programı (antrenman, sıralama, sprint, ısınma, yarış), pist bilgisi (uzunluk, viraj, tur) ve yayın bilgisi eklenir. Takvim sezon sezon gösterilir: tur numaraları, sezon ilerlemesi, canlı / sıradaki / tamamlandı durumları, kazanan ve sıradaki yarış için geri sayım. Saatler Türkiye saati ya da ziyaretçinin kendi saatiyle gösterilebilir.
- **Takvime ekle / abone ol**: her etkinlik `.ics` dosyası ve Google Takvim bağlantısıyla eklenebilir; `/tr/calendar/feed.ics` (ve `/en/...`) tüm sezonu seans saatleriyle veren, telefon takvimlerinin abone olabileceği akıştır.
- **Puan durumu**: lidere puan farkı ve yarış yarış puan tablosu.
- **F1** (`/tr/f1`; eski `/world` adresi buraya yönlenir; anahtar açıkken F1 · MotoGP): dünya şampiyonalarının canlı takvimi, seans saatleri, geri sayım, pilot/takım puan durumu (MotoGP için Moto2 ve Moto3 dahil), son yarışın ilk 10'u ve dünyadan haber başlıkları. Veriler internetten otomatik alınır, 15 dakikada bir arka planda yenilenir; kaynak çökerse son alınan kopya 3 güne kadar gösterilmeye devam eder. "Takip Ettiklerimiz" kartlarında sporcunun güncel şampiyona sırası ve puanı görünür. Ayrıntılar için aşağıdaki "Canlı veriler" bölümüne bakın.
- **Yarış haftası** (`/tr/f1/weekend`, belirli yarış `?round=12`): üstte bu haftanın yarışı, seans programı ve geri sayım (sezon bittiyse şampiyonlar); altında sezonun biten yarışları arasında seçim. Her yarış için podyum (kazanana saniye cinsinden farklarla), öne çıkanlar (kazanan ve farkı, pole'cünün bitirdiği sıra, en çok yükselen, en hızlı tur, bitiremeyenler, yarıştan sonra şampiyona lideri), tam sonuç tablosu (start, kazanılan/kaybedilen sıra, fark, en hızlı tur, puan; tur atlananlar "+1 tur" olarak), tempo grafiği (her pilotun en hızlı turunun yarışın en iyisine farkı), Q1–Q3 sıralama tablosu ve varsa sprint sonucu. Yarıştan 4 gün sonra sonuçlar kalıcı önbelleğe alınır.
- **F1 pistleri** (`/tr/f1/circuits`, pist `/tr/f1/circuits/istanbul` gibi): bu sezonun takvimindeki pistler (sıradaki yarış vurgulu) ve tarihi pistler (İstanbul Park başta) harita çizimleriyle. Pist sayfasında kendini çizen ve üzerinde bir aracın tur attığı harita, GP sayısı, ilk/son GP, tur uzunluğu, bu pistte sıradaki yarış varsa geri sayım, en çok kazanan pilotlar ve takımlar, pole'den gelen galibiyetler, en geriden gelen galibiyet ve 1950'den beri tüm kazananlar ("Tümü / 2000 öncesi / 2000 ve sonrası" düğmeleriyle). **Panel → F1 pistleri**'nden pist tanıtımı ve kritik noktalar (zor virajlar, sollama ve kaza noktaları; `Ad | turdaki konum % | Türkçe | İngilizce`) eklenir; panel haritası konumları %10 aralıklarla gösterir, noktalar sitede haritada numarayla yanıp söner. Pist çizimleri açık kaynak [f1-circuits](https://github.com/bacinger/f1-circuits) verisinden (MIT lisansı) `node scripts/build-circuits.mjs` ile `src/content/circuits.ts` dosyasına dönüştürülür; yaklaşık çizimlerdir.
- **F1 pilotları** (`/tr/f1/drivers`, profil `/tr/f1/drivers/hamilton` gibi): poster tarzı büyük başlık ve gridin kolajıyla açılır; ardından her pilot kaydırdıkça sırayla sahneye çıkar: takım renginde sahnede dev soyadı harfleri, beyaz kavisler ve hız çizgileri arasında fotoğraf bulanıktan netleşerek kayarak gelir, yanında açıklaması (panelden biyografi, yoksa şampiyona durumu), sezon sırası/puan/galibiyet/podyum ve bu sezonun son 6 yarışı (sıra ve puan) durur. Fotoğrafı olmayan pilot için kask silüeti çizilir; en iyi görüntü için panelden arka planı temizlenmiş (şeffaf PNG) portre yükleyin. Hareket yalnızca CSS ile (kaydırmaya bağlı animasyon) yapılır; desteklemeyen tarayıcılarda ve "hareketi azalt" ayarında sahneler durağan görünür. Üstteki şeritten istenen pilota atlanır. Profilde yarış, galibiyet, podyum, pole ve şampiyonluk sayıları, "en büyük başarısı" (şampiyonluk → ilk galibiyet → en iyi sonuç sırasıyla otomatik; panelden değiştirilebilir), takımdaki kaçıncı sezonu ya da bu sezon katıldığı, geçmiş takımları zaman çizelgesinde, sezon sezon sonuçları, son 5 yarışı ve adının geçtiği haber başlıkları görünür. Hepsi Jolpica'daki Grand Prix sonuçlarından hesaplanır (sprintler hariç). İlk açılış birkaç saniyeden 20–30 saniyeye kadar sürebilir (uzun kariyerler için çok sayıda istek, servisin hız sınırına uyarak sırayla atılır); sonra 6 saat önbellekte kalır, biten sezonların puan tabloları hiç yeniden çekilmez. **Panel → F1 pilotları**'ndan her pilota fotoğraf (kaynağıyla), biyografi, en büyük başarı metni, önemli haber, basın toplantısı bağlantısı, YouTube/Vimeo videosu ve F1 öncesi seriler (`YIL | Seri | Takım | Sonuç`) eklenebilir. Yalnızca kullanım hakkınız olan fotoğrafları yükleyin; F1 ve takım logoları kullanılmaz, takım renkleri yalnızca vurgu içindir.
- **Takımını seç:** ilk ziyarette bir pencere F1 takımını sorar (atlanabilir; sitenin altındaki ve F1 sekmelerindeki "Takımını seç" düğmesiyle sonra değiştirilir). Seçim tarayıcıda (`localStorage`, `lb-team`) saklanır; sitenin vurgu rengi takımın rengine döner, ana sayfadaki takım aracının kırmızı boyası (marka işareti ve gümüş kısımlar hariç) takımın rengine boyanır ve dünyadan haber başlıklarında o takımın geçtiği haberler öne alınır. Seçim penceresinde bir takımın üzerine gelince araba önizleme olarak o renge boyanır. Boya, `public/scenes/car-livery-1494.webp` maskesiyle (kırmızı alanlar + ışık/gölge) CSS'te yapılır; araç fotoğrafı değişirse bu maske de yeniden üretilmelidir. Sunucuya hiçbir şey gönderilmez; takım logoları kullanılmaz.
- **Bugün F1 tarihinde** (F1 genel bakış ve ana sayfa): bugünün tarihinde geçmişte kazanılmış Grand Prix'ler ve bugün doğan pilotlar (Türkiye saatine göre). O gün yarış yoksa sonraki 7 gün içindeki ilk yarışlı gün gösterilir. Veriler Jolpica'dan arka planda, diğer isteklerin önüne geçmeden indirilir ve bellekte tutulur, günde bir yenilenir; sunucu yeniden başladıktan sonra ilk birkaç dakika kutu görünmez.
- **Video köşesi** (`/tr/f1/videos`): **Panel → Videolar**'dan YouTube (Shorts dahil), Vimeo ya da Instagram (gönderi / Reels) bağlantısı eklenir; videolar platformlarında kalır, sitede yalnızca gömülür. Oynatıcı tıklanana kadar yüklenmez (o zamana kadar üçüncü tarafa istek gitmez); Shorts ve Reels dikey kartlarda gösterilir.
- **Dedikodu köşesi** (`/tr/f1/gossip`): menüde yer almaz; F1 sekmelerinin yanındaki ve sitenin en altındaki göz kırpan göz simgesiyle açılır. İçerik, "doğrulanmamış söylentiler" uyarısı kabul edilmeden gösterilmez (kabul tarayıcı oturumu boyunca hatırlanır). Her söylenti "Doğrulanmamış" etiketiyle, tarihi ve **zorunlu kaynak bağlantısıyla** (`rel="nofollow"`) görünür; sayfa arama motorlarına kapalıdır (`noindex`) ve site haritasında yoktur. **Panel → Dedikodu köşesi**'nden eklenir. Başka yayınların iddialarını kısaca ve kaynağıyla aktarın; metni kopyalamayın, kişiler hakkında kanıtsız suçlama içeren iddiaları yayımlamayın.
- **Oyun köşesi** (`/tr/f1/play`): **"Hangi F1 pilotusun?"** testi (6 soru; cevaplar karakter özelliklerine puan verir, en yakın pilot sonuç olur; sonuç tarayıcıda saklanır ve test bir kez yapılır; sorular ve sonuç pilotları veritabanındadır ve **Panel → F1 testi**'nden düzenlenir; pilot ya da soru yoksa test gizlenir) ve **start ışıkları** refleks oyunu (beş ışık yanar, 0,2–3 sn rastgele bekleyip söner; erken basmak kalkış ihlali; en iyi süre tarayıcıda saklanır; dokunmatik ve boşluk tuşuyla oynanır).
- **Haftalık gazete** (`/tr/f1/paper`): **Panel → Haftalık gazete**'den her hafta bir sayı eklenir: manşet, kısa giriş ve haberler (her satıra `Başlık | kısa metin`). Sitede en yeni sayı gazete sayfası görünümünde açılır, eski sayılar yandaki arşivden okunur. Yanında gazete satan çocuk çizimi sallanarak "Son dakika!" diye bağırır: panelden sayıya kendi çiziminizi (şeffaf PNG önerilir) yükleyebilirsiniz; çizimi olmayan sayılarda en son yüklenen çizim, hiç yoksa sitenin basit çizimi kullanılır.
- **Seriler** (`/tr/series`, menüde "Seriler"): takip edilen serilerin hepsi tek sayfada. F1 bölümü yayında; Ralli (WRC), MotoGP, Moto2, Superbike ve Karting "Çok yakında" sayfalarıyla duruyor (`/tr/series/rally` gibi: bölümde neler olacağı, bülten çağrısı ve panelde o seriye girilmiş takip ettiğimiz sporcular). F1 sayfalarının, seri sayfalarının ve Türk sporcular sayfasının üstündeki **seri çubuğuyla** seriler arasında tek dokunuşla geçilir. Seri listesi, renkleri ve açıklamaları veritabanındadır ve **Panel → Seriler**'den düzenlenir; bir serinin bölümü yapıldığında "Canlı bölüm yolu" (ör. `/f1`) girilir ve "Yakında" etiketi kalkar. Sporcunun serisi, paneldeki serbest "Seri" alanında serinin "eşleşen kelimeleri"nden biri geçerse bulunur (ör. "Türkiye Ralli Şampiyonası" → Ralli).
- **Türk sporcular** (`/tr/turkiye`): panelde Türkiye uyruklu girilen takip ettiğimiz sporcular yarıştıkları serilere göre gruplanır; her grubun yanında o serinin bölümüne (ya da "yakında" sayfasına) bağlantı vardır. Motosiklet sporcuları `MOTO_ENABLED` kapalıyken burada da gösterilmez.
- **Gazeteci çocuk:** yayında bir gazete sayısı varsa her sayfanın en altında, sağda gazete satan çocuk durur; tıklanınca elindeki gazeteler havaya saçılır ve haftalık gazete açılır (hareket azaltma ayarı açıksa doğrudan açılır).
- Ana sayfadaki **"Dünyada sıradaki" bölümü F1 ve MotoGP'nin sıradaki yarışını geri sayımla, şampiyona liderini (sezon bittiyse şampiyonu) gösterir; veri alınamazsa bölüm gizlenir.
- **Arama** (`/tr/search`): haberler, etkinlikler, sporcular, takip edilen sporcular ve programlar arasında.
- **Bülten**: alt kısımdaki formla açık rızayla abone olunur ve adres e-postayla gelen bağlantıyla onaylanır (çift onay); onaylı adresler panelde (Bülten) listelenir ve her abonenin kişisel çıkış bağlantısıyla CSV olarak indirilir. Gönderimi kendi e-posta aracınızla yaparsınız.
- Haberlere YouTube/Vimeo videosu eklenebilir (oynat düğmesine basılana kadar yüklenmez); haber ve etkinlik sayfalarında paylaşım düğmeleri ve gezinti yolu (breadcrumb) vardır.
- **Takım** (sporcu profilleri), **haberler** (zamanlanmış yayın destekli), **akademi programları** (fiyat etiketiyle) ve **sponsorlar** veritabanında tutulur; değişiklik kaydedildiği anda sitede görünür. Boş bölümler sitede gizlenir.
- **Online kayıt (havale / EFT)**: pist günü ve eğitimlere siteden kayıt alınır. Kontenjan dolunca yeni kayıtlar bekleme listesine düşer. Katılımcıya kayıt kodu, banka bilgileri ve kişisel durum sayfası e-postayla gider; ödemeyi havale açıklamasındaki kodla eşleştirip panelden "Ödeme alındı" dersiniz. Ayrıntılar aşağıdaki "Online kayıt" bölümünde.
- **Sponsorluk sayfası** (`/tr/partners`): neden biz, erişim rakamları, panelden yönetilen sponsorluk paketleri, mevcut sponsorlar ve medya kiti bağlantısı. "Bu paketi konuşalım" iletişim formunu paket adıyla doldurur.
- **Galeri** (`/tr/gallery`): albümler, tam ekran görüntüleyici (klavye ve kaydırma ile), etkinliğe bağlanan albümler etkinlik sayfasında da görünür. Fotoğraflar panelden toplu yüklenir; tarayıcıda küçültülür ve küçük önizlemesi oluşturulur.
- **İstatistikler** (panel): çerezsiz, sitenin kendi sayacı. Günlük sayfa görüntüleme, ziyaret, en çok görüntülenen sayfalar, gelinen siteler, cihaz ve dil. Ayrıntılar "Güvenlik notları" bölümünde.
- **İletişim talepleri** veritabanına kaydedilir, panelden takip edilir ve isteğe bağlı olarak e-postayla bildirilir.
- **Site ayarları** (e-posta, telefon, WhatsApp, adres, sosyal medya, yasal unvan) panelden düzenlenir.
- **KVKK aydınlatma metni** ve **çerez politikası** sayfaları, site haritası, robots.txt, paylaşım görseli ve schema.org verisi hazır.
- Yönetim paneli: `/admin` (şifreli giriş).

---

## Sunucuya kurulum (Plesk "Web Siteleri ve Alan Adları")

Gereksinimler: **Node.js 20.9 veya üstü** (Plesk Node.js eklentisi) ve **PostgreSQL 13 veya üstü**.

### 1. Veritabanı

Plesk'te **Veritabanları → Veritabanı Ekle** bölümünden bir **PostgreSQL** veritabanı ve kullanıcısı oluşturun.
Bağlantı adresi şu biçimde olur:

```
postgres://KULLANICI:ŞİFRE@localhost:5432/VERİTABANI
```

### 2. Dosyalar

Projeyi sitenin klasörüne yükleyin (Git ile ya da Dosya Yöneticisi ile; `node_modules` ve `.next` klasörlerini yüklemeyin).

### 3. Node.js ayarları

Sitenin sayfasında **Node.js** bölümünü açın:

| Ayar | Değer |
| --- | --- |
| Node.js sürümü | 20.9+ (mümkünse 22) |
| Uygulama modu | `production` |
| Belge kök dizini | proje klasörü (ör. `/httpdocs`) |
| Uygulama kök dizini | proje klasörü (ör. `/httpdocs`) |
| Uygulama başlangıç dosyası | `server.js` |

**Özel ortam değişkenleri** bölümüne en az şunları ekleyin (tüm liste `.env.example` dosyasında):

- `DATABASE_URL`: 1. adımdaki bağlantı adresi
- `SESSION_SECRET`: en az 32 karakterlik rastgele bir metin
- `NEXT_PUBLIC_SITE_URL`: ör. `https://www.alanadiniz.com` (**derlemeden önce** tanımlayın; site haritası ve canonical bağlantılar bunu kullanır)
- E-posta bildirimi için: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
  (Plesk'te e-posta hesabınız varsa genelde `SMTP_HOST=localhost`, `SMTP_PORT=587` ve o hesabın kullanıcı adı/şifresi)

> Değişkenleri panel yerine proje klasöründeki bir `.env` dosyasına da yazabilirsiniz. `NEXT_PUBLIC_` ile başlayanlar derleme sırasında koda gömülür; bunları değiştirirseniz yeniden derleyin.

### 4. Kurulum komutları

Sırasıyla **NPM install** düğmesine basın, ardından **Run script** ile şunları çalıştırın:

```bash
npm run setup     # tabloları oluşturur + örnek akademi programlarını ekler
npm run build     # siteyi derler
```

Son olarak **Restart App** düğmesine basın.

### 5. Yönetici hesabı

SSH erişiminiz varsa proje klasöründe şunu çalıştırın (şifre sorulur):

```bash
npm run admin:create -- admin
```

SSH yoksa Plesk'te geçici olarak `ADMIN_PASSWORD` ortam değişkenini ekleyin, **Run script** ile `admin:create -- admin` çalıştırın, ardından değişkeni silin.
Aynı komut mevcut bir kullanıcının şifresini sıfırlamak için de kullanılır (açık oturumları kapanır). Telefonunu ve kurtarma kodlarını kaybeden tek yönetici için `npm run admin:create -- admin --reset-2fa` iki adımlı doğrulamayı da kaldırır.

Diğer kişileri komut satırına gerek kalmadan panelden ekleyin: **Kullanıcılar** sayfası (aşağıdaki "Kullanıcılar ve roller" bölümü).

Panel adresi: `https://alanadiniz.com/admin`

### 6. İlk ayarlar (panelden)

1. **Ayarlar:** e-posta, telefon, WhatsApp, adres, sosyal medya (Instagram, YouTube, TikTok, X, LinkedIn), yasal şirket unvanı ve bildirim e-postasını girin. **Test e-postası gönder** ile SMTP'yi deneyin. Aynı sayfadan ana sayfanın arka plan fotoğrafını yükleyin.
2. **Takım:** sporcuları fotoğraf, numara, branş ve araç bilgisiyle ekleyin.
3. **Takvim & sonuçlar:** etkinlikleri ekleyin (saatler Türkiye saatidir). Yarıştan sonra etkinliği açıp sonuç tablosunu doldurun: takım sporcularını listeden seçin, diğerlerinin adını yazın; "Puanları sıraya göre doldur" 25-20-16… puanlarını yazar. "Sınıf" alanı (ör. Supersport 600) puan durumunu kategorilere ayırır.
4. **Programlar:** örnek akademi / pist günü metinlerini kendi programlarınıza göre düzenleyin, fiyat etiketi ekleyin.
5. **Haberler** ve **Sponsorlar:** ilk içerikleri ekleyin (logolar sitede beyaz tonda gösterilir; şeffaf PNG önerilir).
6. **Kaydırma animasyonları:** Ana sayfada sayfa kaydıkça takımın aracı sahneye girip çıkar, tekerlekler döner, lastik izi çizilir, ikonlar kendini çizer ve fotoğraflar yakınlaşarak yerine oturur. Hareketi azaltma ayarı açık olan cihazlarda animasyon yerine sabit bir düzen gösterilir. Otomobil olarak varsayılan olarak takımın arka planı silinmiş fotoğrafı (`public/scenes/`) kullanılır; tekerlekleri ayrı katmanlardır ve kaydırdıkça döner. Başka bir görsel için Ayarlar → "Ana sayfa sahnesi" bölümünden motosiklet ve otomobil fotoğrafı yükleyin: arka planı şeffaf (PNG/WebP), yandan çekilmiş ve önü sağa bakan bir görsel en iyi sonucu verir. Fotoğraf aynı hareketle geçer; boş bırakılırsa çizim kullanılır. Yalnızca kullanma hakkınız olan fotoğrafları yükleyin.
6. **Tema:** Site yalnızca koyu temadadır. Yönetim paneli her zaman açık temadadır.
6. **Takip edilen sporcular:** `/athletes` sayfasında Türkiye'den ve dünyadan takip ettiğiniz sporcular listelenir. Bu sayfa takım kadrosundan ayrıdır ve "takımımızın üyesi değildir" notuyla gösterilir. Telif nedeniyle fotoğraf yoktur; her kayıtta bilginin kaynağı ve kontrol tarihi yer alır. `npm run db:seed` 12 Aralık 2026'da doğrulanmış 11 sporcuyu ekler. Kadrolar her sezon değiştiği için bilgileri sezon başında kontrol edip güncelleyin.
6. **Sporcular:** `/riders` sayfasında MotoGP ve Moto2'nin güncel kadrosu otomatik listelenir (Türkiye ayrı bölümde, dünya seriye göre süzülebilir). Bir sporcuya tıklayınca biyografi, kariyerin dönüm noktalarının çizilen bir pist üzerinde sırayla belirdiği "Kariyer yolu" ve yıllara göre galibiyet/podyum grafiği açılır (grafik tablo olarak da gösterilebilir). Panel → Sporcular'dan bir MotoGP sporcusuna fotoğraf ve biyografi ekleyebilir, sırasını değiştirebilir ya da gizleyebilirsiniz; biyografi boşsa istatistiklerden kısa bir biyografi otomatik yazılır. Diğer serilerden sporcuları (ör. WorldSBK, Türkiye şampiyonası) "Sporcu ekle" ile elle girin: kazandığı yarışları `YIL | Pist | Seri | Yarış adı`, sezonları `YIL | Seri | galibiyet | podyum | sıra` satırlarıyla yazın. **Fotoğraflar:** MotoGP servisinin fotoğrafları kullanılmaz; yalnızca kullanma hakkınız olan (lisanslı, izinli ya da kendi çektiğiniz) fotoğrafları yükleyin. Fotoğraf kaynağı alanı zorunludur ve fotoğrafın üzerinde gösterilir.
6. **Reklamlar (yalnızca yönetici):** Panel → Reklamlar. Sitede dört sabit reklam yeri vardır: ana sayfada son haberlerin altı, haber yazılarının sonu, Haberler sayfasında listenin altı ve F1 · MotoGP sayfasında sonuçlarla başlıklar arası. Her yerde aynı anda tek banner görünür; aynı yere birden çok reklam koyarsanız "ağırlık"a göre dönüşümlü gösterilir. Masaüstü banner (önerilen 1600×200 px) zorunludur; telefon için ayrı bir banner (960×300 px) eklenebilir. Başlangıç/bitiş tarihi (Türkiye saatiyle, bitiş günü dahil) ve dil seçilebilir. Reklam yoksa o yerde "Reklamınız burada olabilir" yazan kesik çizgili bir alan görünür ve İletişim sayfasına (sponsorluk konusu seçili) götürür. Banner'lar "Reklam" etiketiyle ve `rel="sponsored"` bağlantıyla gösterilir. Reklam ağı ya da çerez kullanılmaz; listede her reklamın son 30 gün ve toplam görüntülenme (banner'ın yarısı 1 saniye ekranda kaldığında), tıklama sayısı ve tıklama oranı görünür.
6. **Online kayıt:** Ayarlar → "Kayıt ve ödeme" bölümüne hesap sahibi, banka, IBAN ve ödeme süresini (gün) girin. Sonra etkinliği açıp "Online kayıt" bölümünden kaydı açın; ücret (boş = ücretsiz), kontenjan ve son kayıt tarihini yazın. Ücretli kayıt IBAN girilmeden açılamaz.
6. **Sponsorluk sayfası:** Sponsorlar sayfasının altından paketleri ekleyin (bir tanesini "öne çıkan" yapabilirsiniz). Ayarlar → "Sponsorluk sayfası" bölümüne medya kiti bağlantısını ve erişim rakamlarını `45K | Instagram takipçisi | Instagram followers` biçiminde satır satır yazın.
6. **Galeri:** Galeri → Yeni albüm; kaydettikten sonra fotoğrafları seçip yükleyin, açıklama, sıra ve kapak fotoğrafını belirleyin. Yalnızca hakkı size ait fotoğrafları yükleyin.
6. **Güvenlik:** Hesabım sayfasından iki adımlı doğrulamayı açın ve kurtarma kodlarını saklayın. Panelde başka kişiler çalışacaksa onlara Kullanıcılar sayfasından kendi hesaplarını açın; şifre paylaşmayın.
6. **KVKK metni:** `/tr/privacy` sayfasındaki metin genel bir şablondur ve ayarlardaki unvan/adresle doldurulur. Metinler (KVKK ve çerez politikası, Türkçe/İngilizce) **Panel → Yasal metinler**'den düzenlenir (yalnızca yönetici); `{company}`, `{address}`, `{email}` ayarlardan doldurulur. Yayına almadan önce bir hukukçuya kontrol ettirmenizi öneririz.

### Güncelleme

Yeni kodu yükledikten sonra: **NPM install** → `npm run db:migrate` → `npm run build` → **Restart App**. Güncellemeden önce `npm run db:backup` ile yedek almanız önerilir.

> **Kayıt hatırlatmaları (`009_registration_reminders.sql`):** Migration sırasında ödeme bekleyen kayıtlara ve 26 saat içinde başlayacak etkinliklerin onaylı katılımcılarına hatırlatma gönderilmiş sayılır; böylece güncellemeden sonra toplu e-posta gitmez.

> **Bülten çift onayı (`008_newsletter_double_opt_in.sql`):** Mevcut aboneler onaylı sayılır; bundan sonraki kayıtlar e-postadaki bağlantıyla onaylanana kadar "Onay bekliyor" olarak kalır. Onay e-postası için SMTP gerekir.

> **Web hizmetleri sürümünden geçiş:** `003_motorsport.sql` eski `projects` tablosunu `posts` (haberler) olarak yeniden adlandırır, iletişim formundaki bütçe alanını "araç / deneyim" alanına çevirir ve eski 6 varsayılan web hizmetini **yalnızca hiç düzenlenmemişse** siler. Düzenlediğiniz eski hizmetler kalır; onları **Programlar** sayfasından silin. Ardından `npm run db:seed` örnek motor sporları programlarını ekler. Eski `/services`, `/projects`, `/about` adresleri yeni sayfalara yönlendirilir.

> Derleme sırasında yazı tipleri (Barlow) Google Fonts'tan indirilir; sunucunun derleme anında internete çıkabilmesi gerekir.

> cPanel kullanıyorsanız adımlar aynıdır: **Setup Node.js App** ekranında başlangıç dosyası olarak `server.js` seçin.

---

## Render'a kurulum

Depodaki `render.yaml`, bir Node web servisi ve bir PostgreSQL veritabanı tanımlar. Görseller veritabanında saklandığı için Render'ın geçici diski sorun olmaz.

1. Render → **New → Blueprint** → bu depoyu ve dalı seçin.
2. İstenen değerleri girin: `NEXT_PUBLIC_SITE_URL` (ör. `https://late-breaker.onrender.com`, sonra kendi alan adınız) ve `NEXT_PUBLIC_CONTACT_EMAIL`. SMTP alanları isteğe bağlıdır. `SESSION_SECRET` otomatik üretilir.
3. **Apply.** Komutlar şunlardır:
   - Build: `npm ci --include=dev && npm run build`
   - Start: `npm run db:migrate && npm start` (tablolar her açılışta kontrol edilir)
4. **Örnek veri ve yönetici (bir kez).** Veritabanı sayfasından **External Database URL**'i kopyalayın ve kendi bilgisayarınızda proje klasöründe çalıştırın:
   ```bash
   DATABASE_URL="<External URL>?sslmode=require" npm run setup
   DATABASE_URL="<External URL>?sslmode=require" npm run admin:create -- admin
   ```
   Ücretli planda bu komutları servisin **Shell** sekmesinde `DATABASE_URL=...` yazmadan da çalıştırabilirsiniz.
5. **Alan adı:** Settings → Custom Domains. Ardından `NEXT_PUBLIC_SITE_URL`'i güncelleyip **Manual Deploy** yapın (`NEXT_PUBLIC_` değerleri build sırasında sayfalara gömülür).

Ücretsiz planda servis 15 dakika boşta kalınca uyur (ilk açılış yaklaşık 1 dakika sürer) ve ücretsiz veritabanının süresi sınırlıdır. Gerçek yayın için ücretli plan önerilir; planı `render.yaml` içinden veya panelden değiştirebilirsiniz.

## Geliştirme ortamı

```bash
npm install
cp .env.example .env          # DATABASE_URL ve SESSION_SECRET'i doldurun
npm run setup                 # tablolar + örnek programlar
npm run admin:create -- admin # yönetici
npm run dev                   # http://localhost:3000
```

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Production derlemesi (veritabanı bağlantısı gerektirmez) |
| `npm start` | Derlenmiş siteyi `server.js` ile başlatır (`PORT`, varsayılan 3000) |
| `npm run db:migrate` | `db/migrations/*.sql` içindeki uygulanmamış değişiklikleri uygular |
| `npm run db:seed` | 4 örnek akademi / pist günü programını ve takip edilen sporcuları ekler (var olanlara dokunmaz) |
| `npm run setup` | migrate + seed |
| `npm run admin:create -- <ad> [--reset-2fa]` | Yönetici ekler / şifresini sıfırlar; `--reset-2fa` iki adımlı doğrulamayı kaldırır |
| `npm run db:backup` | Veritabanının tam yedeğini `backups/` klasörüne alır (ayrıntı: Yedekleme) |
| `npm run db:restore -- <dosya> --yes` | Yedeği geri yükler; mevcut içeriğin yerine geçer |
| `npm run lint` · `npm run typecheck` | ESLint ve TypeScript kontrolü |
| `npm test` | Birim testleri (Vitest; veritabanı gerektirmez) |
| `npm run test:e2e` | Tarayıcı testleri (Playwright); önce `npm run build`, ayrıntı aşağıda |

## Veritabanı

| Tablo | İçerik |
| --- | --- |
| `events` | Takvim: yarış, pist günü, eğitim (tarih, pist, branş, kayıt bağlantısı, TR/EN metinler, görsel) |
| `results` | Etkinlik sonuçları (sporcu veya isim, takım, sınıf, sıra, DNF/DNS/DSQ, süre, puan) |
| `drivers` | Takım sporcuları (numara, branş, araç, ülke, TR/EN rol ve biyografi, fotoğraf) |
| `posts` | Haberler (durum: `draft` taslak, `review` onay bekliyor, `published` yayında; kategori, yayın tarihi, manşet, TR/EN metinler, kapak görseli, yazan/düzenleyen/onaylayan) |
| `post_notes` | Haber geçmişi ve ekip notları (oluşturuldu, onaya gönderildi, onaylandı, düzeltme istendi, yayından kaldırıldı, eski sürüm geri yüklendi) |
| `post_revisions` | Haberlerin eski sürümleri (her kayıtta önceki metin; haber başına son 30) |
| `post_templates` | Haber şablonları (8 hazır şablonla gelir, panelden değiştirilebilir) |
| `services` | Akademi programları (TR/EN başlık, özet, içerik, fiyat etiketi, ikon, sıra) |
| `sponsors` | Sponsorlar (seviye, logo, bağlantı, sıra) |
| `athletes` | Takip edilen sporcular, takım dışı (seri, takım, not, kaynak, kontrol tarihi) |
| `ads`, `ad_stats` | Reklamlar (yer, banner görselleri, bağlantı, tarih aralığı, dil, ağırlık) ve reklam başına günlük görüntülenme/tıklama toplamları |
| `riders` | Sporcular sayfası: MotoGP sporcularına eklenen fotoğraf, fotoğraf kaynağı, biyografi, sıra ve gizleme (`motogp_id` dolu) ile elle eklenen sporcular (yarış ve sezon satırlarıyla) |
| `series` | Seriler (TR/EN ad ve açıklama, etiket, renk, canlı bölüm yolu, sporcu eşleştirme kelimeleri, sıra) |
| `quiz_drivers`, `quiz_questions` | "Hangi F1 pilotusun?" testinin sonuç pilotları (özellik puanları, TR/EN metin) ve soruları (cevaplar ve puanları) |
| `legal_docs` | KVKK aydınlatma metni ve çerez politikası (TR/EN; `{company}`, `{address}`, `{email}` ayarlardan doldurulur) |
| `media` | Yüklenen görseller (veritabanında saklanır; yedeklemeye dahildir, yeniden yüklemede kaybolmaz) |
| `media_variants` | Görsellerin küçültülmüş AVIF/WebP kopyaları (ilk istekte üretilir; yedeğe alınmaz, gerekince yeniden üretilir) |
| `site_settings` | Panelden düzenlenen site ayarları |
| `contact_requests` | İletişim formu talepleri (durum: `new`, `read`, `archived`) |
| `newsletter_subscribers` | Bülten aboneleri (dil, onay anahtarı ve tarihi, kişisel çıkış anahtarı) |
| `admin_users` | Panel kullanıcıları (şifreler scrypt ile saklanır) |
| `schema_migrations` | Uygulanan migration dosyaları |

Şema değişikliği için `db/migrations/` içine sıradaki numarayla yeni bir `.sql` dosyası ekleyin (ör. `002_...sql`) ve `npm run db:migrate` çalıştırın.

## API

| Uç nokta | Açıklama |
| --- | --- |
| `POST /api/cron` | Saatlik işleri hemen çalıştırır (`Authorization: Bearer <CRON_SECRET>`; ayrıntı: Online kayıt) |
| `GET /tr/register` | Kaydı açık en yakın etkinliğin formuna yönlendirir |
| `GET /api/health` | Uygulama ve veritabanı durumu (veritabanına ulaşılamazsa `503`); erişim takibi için |
| `GET /api/ad/<id>` | Reklam tıklaması: sayılır ve reklamverenin adresine yönlendirir (bilinmeyen ya da kapalı reklam ana sayfaya gider) |
| `POST /api/ad/<id>` | Reklam görüntülenmesi (banner ekranda görününce sayfa gönderir) |
| `GET /api/riders/<kısa-ad>?lang=tr\|en` | Bir sporcunun biyografisi, dönüm noktaları ve sezonları (Sporcular sayfasındaki açılır pencere için) |
| `GET /api/services?lang=tr\|en` | Yayındaki programlar (JSON) |
| `GET /media/<id>` | Yüklenen görsel, olduğu gibi (kalıcı önbellekli) |
| `GET /media/<id>?w=640` | Aynı görsel en fazla 640 px genişlikte; tarayıcı destekliyorsa AVIF ya da WebP. İzin verilen genişlikler: 256, 384, 640, 828, 1080, 1280, 1920 |
| `GET /sitemap.xml`, `/robots.txt` | Arama motorları için |
| `POST /api/contact` | İletişim formu: `{ name, email, phone?, company?, service, details?, message, consent, locale? }` |

`/api/contact` alanları doğrular (hatalı alanlar `422` ile döner), konunun (yayındaki bir program ya da `sponsorship`, `press`, `other`) geçerli olup olmadığını kontrol eder, aynı IP'den 10 dakikada en fazla 5 istek kabul eder (`429`), bot tuzağı içerir ve talebi `contact_requests` tablosuna yazar. Yanıt gönderildikten sonra SMTP ayarlıysa size bildirim e-postası atar (e-postayı yanıtlamak doğrudan müşteriye gider) ve `CONTACT_WEBHOOK_URL` tanımlıysa bir kopyasını oraya gönderir.

## Canlı veriler

| Veri | Kaynak | Not |
| --- | --- | --- |
| F1 takvim, puan, sonuç | [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) (`api.jolpi.ca`, Ergast'ın devamı) | Açık, ücretsiz; adil kullanım sınırı var. |
| MotoGP / Moto2 sporcuları, sezon istatistikleri, kariyer dönüm noktaları | `api.motogp.pulselive.com` | Sporcular sayfası için; 6 saatte bir yenilenir. Servisin sporcu fotoğrafları ve biyografi metinleri kullanılmaz. |
| MotoGP takvim, puan, sonuç | `api.motogp.pulselive.com` (motogp.com'un kullandığı servis) | **Resmî olmayan**, belgelenmemiş bir servistir; biçimi haber vermeden değişebilir. Bozulursa sayfa "veri alınamıyor" uyarısı gösterir, sitenin geri kalanı etkilenmez. |
| Haber başlıkları | RSS: TR için tr.motorsport.com, EN için Autosport, Crash.net, The Race | Panel → Ayarlar → "Canlı veriler" bölümünden her dil için kendi RSS adreslerinizi (en fazla 10) yazabilirsiniz. Telif nedeniyle yalnızca başlık, tarih ve kaynağa bağlantı gösterilir. |

- İstekleri ziyaretçinin tarayıcısı değil sunucu yapar; ziyaretçi bilgisi dış kaynaklara gönderilmez. Sunucunun şu adreslere HTTPS (443) ile çıkabilmesi gerekir: `api.jolpi.ca`, `api.motogp.pulselive.com` ve kullandığınız RSS adresleri (varsayılanlar: `tr.motorsport.com`, `www.autosport.com`, `www.crash.net`, `www.the-race.com`). Plesk'te bir güvenlik duvarı giden bağlantıları kısıtlıyorsa bunları izinli listeye ekleyin.
- Panel → Ayarlar → "Canlı verileri şimdi yenile" önbelleği temizler; veriler bir sonraki ziyarette yeniden alınır.
- Sunucu bir HTTP proxy arkasındaysa Node.js'in yerleşik `fetch`'i proxy'yi kendiliğinden kullanmaz: `HTTPS_PROXY` ile birlikte `NODE_USE_ENV_PROXY=1` tanımlayın (Node 22.21+).
- Site Formula 1, FIA, MotoGP ya da Dorna ile bağlantılı değildir; sayfada bu yönde bir uyarı bulunur.

## Online kayıt

1. Ziyaretçi etkinlik sayfasındaki formu doldurur. Aynı e-postayla ikinci kayıt açılmaz, önceki kaydın e-postası yeniden gönderilir. Kontenjan kontrolü veritabanında kilitli yapılır; iki kişi aynı anda son yeri alamaz.
2. Kayıt `LB-XXXXXX` kodunu alır ve durumu **Ödeme bekliyor** olur (ücretsizse doğrudan **Onaylandı**, kontenjan doluysa **Bekleme listesi**).
3. Katılımcıya banka bilgileri, açıklamaya yazılacak kod ve son ödeme günü e-postayla gider; ayrıca tahmin edilemeyen bir bağlantıyla kendi durum sayfasını görür (arama motorlarına kapalı). Size de bildirim gelir.
4. Panel → **Kayıtlar**: etkinlik ve duruma göre süzülür; "Ödeme alındı", "Yer aç", "İptal et" düğmeleri durumu değiştirir ve isterseniz katılımcıya e-posta gönderir. **CSV indir** listeyi Excel'e aktarır.

Ödeme otomatik doğrulanmaz; banka hareketlerini kayıt koduyla sizin eşleştirmeniz gerekir. E-postalar için SMTP ayarlı olmalıdır; değilse kayıt yine alınır, yalnızca e-posta gitmez.

**Otomatik işler** (sunucu saatte bir kontrol eder):

- **Ödeme hatırlatması:** Ödeme bekleyen katılımcıya son ödeme gününden 2 gün önce banka bilgileriyle bir hatırlatma gider. Ödeme süresi 3 günden kısaysa hatırlatma sürenin yarısında gider. Her kayda bir kez gönderilir; süresi geçen kayda gönderilmez. Süresi geçen kayıtlar otomatik iptal edilmez, panelin Özet sayfasında uyarı olarak görünür.
- **Etkinlikten bir gün önce:** Onaylanmış katılımcılara yer, saat ve getirilecekleri hatırlatan "yarın görüşüyoruz" e-postası gider.
- **Bekleme listesi:** Bir kayıt iptal edilince ya da silinince, ya da kontenjan artırılınca, bekleme listesindeki ilk kişi kendiliğinden kayda alınır. Ücretli etkinlikte durumu "Ödeme bekliyor" olur ve ödeme süresi o andan başlar. Ücretsiz etkinlikte kaydı doğrudan onaylanır. Kişiye banka bilgileriyle e-posta, size de bildirim gider.

Sunucu ziyaretler arasında uykuya geçiyorsa (ör. Render ücretsiz plan) saatlik kontrol çalışmaz. Bu durumda `CRON_SECRET` (en az 16 karakter) tanımlayın ve bir zamanlanmış görevden ya da izleme servisinden saatte bir şu isteği gönderin:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://www.ornek.com/api/cron
```

Dışarıdan tetikleme kullanıyorsanız isterseniz `JOBS_DISABLED=1` ile sunucudaki zamanlayıcıyı kapatabilirsiniz. İkisi birlikte çalışsa da aynı e-posta iki kez gitmez.

**Üstteki "Kayıt ol" düğmesi** `/tr/register` adresine gider. Bu adres, kaydı açık olan en yakın etkinliğin kayıt formuna yönlendirir; boş yeri olan etkinlikler önce gelir. Kaydı açık etkinlik yoksa iletişim formuna gider.

## Bülten

1. Ziyaretçi alt kısımdaki forma e-postasını yazar. Sitenin yanıtı her durumda aynıdır ("e-postanıza gelen bağlantıyla onaylayın"); böylece bir adresin kayıtlı olup olmadığı dışarıdan anlaşılamaz.
2. Adrese onay e-postası gider. Bağlantı bir onay sayfası açar; abonelik ancak oradaki düğmeye basılınca onaylanır. E-posta güvenlik tarayıcıları bağlantıyı açsa bile kendiliğinden onay olmaz.
3. Bağlantı 7 gün geçerlidir. 7 gün içinde onaylanmayan adresler kendiliğinden silinir. Aynı adrese 10 dakikada en fazla bir onay e-postası gider; onaylı adrese yeniden e-posta gönderilmez.
4. Panel → **Bülten**: onaylı ve onay bekleyen sayılar görünür. **CSV indir** yalnızca onaylı adresleri, kişisel çıkış bağlantısı ve onay tarihiyle verir.

SMTP ayarlı değilse onay e-postası gidemez ve kayıtlar onaylanamaz; panel bu durumda uyarı gösterir.

## Yedekleme

Görseller de veritabanında durduğu için tek bir yedek dosyası sitenin tüm içeriğini kapsar. Komutlar sunucuda (veya `DATABASE_URL`'i vererek kendi bilgisayarınızda) PostgreSQL istemci araçlarını (`pg_dump`, `pg_restore`) gerektirir. Sürümleri veritabanı sunucusununkiyle aynı ya da daha yeni olmalıdır.

```bash
npm run db:backup                                   # backups/latebreaker-20261212-031500.dump
BACKUP_DIR=/var/backups/latebreaker BACKUP_KEEP=30 npm run db:backup
npm run db:restore -- backups/latebreaker-20261212-031500.dump        # yalnızca dosyayı kontrol eder
npm run db:restore -- backups/latebreaker-20261212-031500.dump --yes  # geri yükler
```

- `BACKUP_KEEP` (varsayılan 14) en yeni kaç yedeğin tutulacağını belirler; eskiler silinir. `0` hepsini tutar.
- Yarım kalan yedek `.part` uzantısıyla kalır ve sayılmaz. Geri yükleme tek işlem içinde yapılır: hata olursa veritabanı değişmez.
- Şifre komut satırına yazılmaz; `DATABASE_URL`'den ortam değişkeniyle aktarılır.
- **Yedekleri aynı sunucuda bırakmayın.** Klasörü düzenli olarak başka bir yere (bulut depolama, kendi bilgisayarınız) kopyalayın. Yedekte kişisel veriler (talepler, kayıtlar, aboneler) bulunur; güvenli saklayın.
- Ara ara bir yedeği boş bir test veritabanına geri yükleyip açılıyor mu deneyin. Denenmemiş yedek, yedek sayılmaz.

**Otomatik yedek:**

- **Plesk:** Araçlar ve Ayarlar → Zamanlanmış Görevler (veya alan adının "Zamanlanmış Görevler" sayfası) → Görev ekle → "Komut çalıştır": `cd /var/www/vhosts/ornek.com/httpdocs && npm run db:backup`. Günlük, gece saatinde çalıştırın. Plesk'in kendi "Yedekleme Yöneticisi" veritabanını da yedekleyebilir; ikisi birlikte kullanılabilir.
- **Linux cron:** `15 3 * * * cd /srv/latebreaker && npm run db:backup >> backups/backup.log 2>&1`
- **Render:** Ücretli PostgreSQL planları günlük yedek alır ve belirli bir ana geri dönmeye izin verir. Ücretsiz veritabanında yedek yoktur ve süresi dolunca silinir. Kendi bilgisayarınızdan External Database URL ile alın: `DATABASE_URL="<External URL>?sslmode=require" npm run db:backup`.

## Hata ve erişim takibi

**Hata uyarıları.** Sunucuda bir sayfa, form veya API hata verirse:

- Sunucu günlüğüne tek satır yazılır: `[error] {"time":…,"method":"GET","path":"/tr/…","route":…,"message":…}`.
- SMTP ayarlıysa `ERROR_ALERT_EMAIL` adresine e-posta gider. Bu boşsa Ayarlar'daki bildirim adresi kullanılır.
- `ERROR_WEBHOOK_URL` tanımlıysa uyarı oraya da JSON olarak gönderilir (`text` ve `content` alanları olduğu için Slack, Discord ve Teams gelen webhook'larıyla doğrudan çalışır).

Aynı hata 30 dakikada en fazla bir kez bildirilir. Toplamda saatte en fazla 10 uyarı gider; atlananların sayısı bir sonraki uyarıda yazar. Uyarılarda çerez, başlık ve adres sorgusu (ör. onay bağlantısındaki anahtar) bulunmaz. 404 ve yönlendirmeler hata sayılmaz.

**Erişim takibi.** Siteniz tamamen kapanırsa uygulama kendisi haber veremez; bunun için dışarıdan bir izleme servisi kullanın. UptimeRobot, Better Stack, Uptime Kuma gibi servislerde yeni bir HTTP monitörü açın:

- Adres: `https://www.ornek.com/api/health`
- Beklenen yanıt: `200`. Veritabanına ulaşılamazsa `503` döner. İsterseniz yanıtta `"status":"ok"` aranmasını da isteyin.
- Aralık: 1–5 dakika. Uyarı e-postasını telefonunuza gelecek bir adrese yönlendirin.

Render, `render.yaml`'daki `healthCheckPath` ile aynı adresi kullanır: yeni bir sürüm sağlıklı yanıt vermezse eski sürüm çalışmaya devam eder.

## Haber masası

Panel → Haberler. Haberler artık üç durumdan geçer: **Taslak → Onay bekliyor → Yayında** (yayın tarihi ileride olanlar "Zamanlanmış" görünür ve o saatte kendiliğinden yayına girer). Liste durum sekmeleri, arama, kategori ve "yalnızca benimkiler" filtresiyle açılır; her satırda yazar, son değişiklik, son 30 günün görüntülenmesi ve not sayısı görünür.

- **Yeni haber üç yoldan başlar:** boş sayfa, şablon ya da takvimden otomatik taslak. Geçmiş bir yarış seçilirse **yarış raporu** (başlık takımımızın en iyi sonucundan, takımımızın sonuçları, sınıf sınıf ilk üç, etkinlik bağlantısı), yaklaşan bir etkinlik seçilirse **ön bakış** (pist bilgisi, seans programı Türkiye saatiyle, yayın ve kayıt bilgisi) hazır gelir. Yalnızca insanın yazabileceği yerler (yarışın hikâyesi, sporcu sözleri) `[BÜYÜK HARF]` yer tutucu olarak kalır.
- **Şablonlar:** Haberler → Şablonlar. Yarış raporu, ön bakış, hızlı sonuç, pist günü, akademi kayıtları, sponsor, yeni sporcu ve etkinlik özeti şablonları TR/EN hazır gelir. Değişebilir, silinebilir ya da bir haber "Şablon olarak kaydet" ile şablona çevrilebilir.
- **Editör:** Türkçe/İngilizce sekmeleri, biçim araç çubuğu, Yaz/Önizle geçişi, kelime sayısı ve okuma süresi, başlık/özet karakter sayaçları, doldurulacak alan etiketleri (tıklayınca o yeri seçer), Google sonuç önizlemesi. Yazılanlar kaydedilene kadar tarayıcıda yedeklenir; sekme kapanırsa bir sonraki açılışta "Geri yükle" çıkar. Kısa ad (URL) yayınlanana kadar başlığı takip eder.
- **Biçim:** paragrafları boş satırla ayırın; `## Ara başlık`, `- madde`, `1. numaralı madde`, `> alıntı`, `**kalın**`, `[bağlantı metni](https://…)` ya da site içi `[metin](/tr/calendar)`. Eski haberler düz paragraf olarak aynen görünür.
- **Yayın öncesi kontrol:** eksik başlık/özet, doldurulmamış yer tutucu, geçersiz video bağlantısı, hatalı kısa ad gibi **engeller** düzeltilmeden haber onaya gönderilemez ve yayınlanamaz. Uzun başlık, kısa metin, çok uzun paragraf, eksik çeviri, kapak fotoğrafı yok, aynı başlıkta başka haber gibi durumlar **öneri** olarak gösterilir; tıklayınca ilgili alana gider.
- **Roller:** editör taslak yazar ve **onaya gönderir** (Ayarlar'daki bildirim adresine e-posta gider, SMTP ayarlıysa); onay bekleyen haberini geri çekebilir. Yayındaki haberleri yalnızca yönetici değiştirir; editör o haberlere not yazabilir. Yönetici doğrudan yayınlar, onay bekleyenleri "Onayla" ya da notla "Düzeltme iste" ile karşılar, yayındakini yayından kaldırabilir. Özet sayfasında yöneticiye onay bekleyenler, editöre kendi taslakları görünür.
- **Önizleme:** `/tr/preview/news/<id>` ve `/en/preview/news/<id>` taslağı sitedeki görünümüyle gösterir; yalnızca panele giriş yapmış kişiler açabilir, arama motorlarına kapalıdır.
- **Notlar ve geçmiş:** her haberin altında kim ne zaman oluşturdu, gönderdi, onayladı yazar; ekip not bırakabilir. **Eski sürümler** listesinden önceki bir metin tek tıkla geri yüklenir (o anki metin de geçmişe kaydedilir). "Taslak kopyasını oluştur" haberi fotoğrafsız yeni bir taslak olarak çoğaltır.

Bu özellik `013_editorial.sql` migration'ını gerektirir: sunucuda güncellemeden sonra `npm run db:migrate` çalıştırın. Mevcut haberler bozulmaz: yayındakiler "Yayında", gizli olanlar "Taslak" olur.

## Kullanıcılar ve roller

Panele girişte **Özet** sayfası açılır: yeni talepler, ödeme bekleyen ve süresi geçen kayıtlar, bekleme listesi, son 7 günün görüntülenmesi, bülten aboneleri, yaklaşan etkinliklerin doluluğu ve yapılması gerekenler (2FA kapalı, SMTP eksik gibi). Editörler bu sayfada kişisel veri görmez. İletişim talepleri `/admin/requests` adresine taşındı.

| Rol | Erişim |
| --- | --- |
| **Yönetici** | Her şey: talepler, kayıtlar, bülten aboneleri, ayarlar, kullanıcılar ve tüm içerik |
| **Editör** | Takvim ve sonuçlar, takım, takip edilen sporcular, haberler, programlar, sponsorlar, galeri, istatistikler |

Editör, kişisel veri içeren sayfaları (talepler, kayıtlar, bülten) ve ayarları göremez; menüde de çıkmaz, adresi elle yazsa bile sunucu geri çevirir.

- **Kullanıcı eklemek:** Kullanıcılar → kullanıcı adı ve rol. Sistem tek seferlik gösterilen geçici bir şifre üretir; kişiye güvenli bir yoldan iletin, ilk girişte Hesabım'dan değiştirsin.
- **Şifre sıfırlama / 2FA sıfırlama / silme** aynı sayfadadır; sıfırlanan ya da silinen kullanıcının açık oturumları hemen kapanır. Son yönetici silinemez ve rolü düşürülemez.
- **İki adımlı doğrulama (2FA):** Hesabım → "İki adımlı doğrulamayı aç". QR kod Google Authenticator, Microsoft Authenticator, 1Password, Authy gibi uygulamalarla okutulur. Açılınca 8 tek kullanımlık kurtarma kodu bir kez gösterilir. Girişte şifreden sonra uygulamadaki 6 haneli kod istenir; her kod bir kez kullanılabilir.
- 2FA anahtarı veritabanında `SESSION_SECRET`'tan türetilen anahtarla şifreli tutulur. **`SESSION_SECRET`'ı değiştirirseniz** tüm oturumlar kapanır ve 2FA açık hesaplar kod giremez: bu kişiler kurtarma koduyla girip 2FA'yı kapatıp yeniden açmalı (ya da bir yönetici "2FA'yı sıfırla" demeli).
- Şifre değişince, 2FA açılıp kapanınca diğer cihazlardaki oturumlar kapanır.

## Testler ve sürekli entegrasyon

- `npm test`: TOTP (RFC 6238 test vektörleri), kurtarma kodları ve şifreleme, IBAN, ayar ve iletişim formu doğrulaması, video bağlantıları, istatistik sayacının bot/yol/kaynak kuralları, RSS ayrıştırma, puan tablosunda isim eşleştirme, kayıt penceresi, hız sınırlayıcı ve hata uyarılarının sınırlanması.
- `npm run test:e2e`: derlenmiş siteyi 3100 portunda başlatır ve masaüstü + mobil tarayıcıda tüm genel sayfaları (hata olmadan açılıyor mu), 404, robots.txt, site haritası, takvim akışı, sayaç uç noktası, iletişim formu ve dil değişimini dener. `E2E_ADMIN_USER` ve `E2E_ADMIN_PASSWORD` verilirse panel testleri de çalışır: hatalı şifre, tüm panel sayfaları, editör kısıtları (geçici bir editör açıp siler). Test iletişim formuna bir talep gönderir; canlı veritabanında çalıştırmayın.
- `.github/workflows/ci.yml`: GitHub'a her gönderimde lint, tür kontrolü ve birim testleri; ardından boş bir PostgreSQL ile derleme ve tarayıcı testleri çalışır. İş akışındaki şifreler yalnızca o geçici test veritabanı içindir.

## Hız

- **Görseller:** Sayfalar her görseli ekran boyutuna uygun genişlikte ister (`srcset`); sunucu kopyayı tarayıcının desteklediği en hafif biçimde (AVIF, WebP, yoksa JPG/PNG) verir. Kopya ilk istekte [sharp](https://sharp.pixelplumbing.com) ile üretilir ve veritabanında saklanır, sonraki istekler doğrudan okunur. Telefonlar artık masaüstü boyutunu indirmez. `sharp` sunucuda kurulamazsa site çalışmaya devam eder ve orijinal görseller gider. Plesk'te **NPM install** bunu kendiliğinden kurar.
- **Ana sayfa:** Statik bölümler ayrı `<Suspense>` sınırları içindedir. Böylece React sayfayı tek uzun görev yerine parça parça etkileşimli hale getirir ve sayfa yüklenirken takılmaz.
- **İlk ekran:** Sayfa ilk açıldığında ekranda olan bölümler kayarak gelme animasyonu olmadan hemen görünür. Aşağıdakiler kaydırınca yine animasyonla gelir. Böylece sayfanın en büyük öğesi animasyonu beklemez.
- **Yazı tipleri:** Yalnızca kullanılan kalınlıklar yüklenir.

Lighthouse (mobil, yerel ölçüm) sonuçları:

| Sayfa | Önce | Sonra |
| --- | --- | --- |
| Ana sayfa | 66 (LCP 5,0 sn, TBT 600 ms) | 84–92 (LCP 1,4 sn, TBT 340–510 ms) |
| Haberler | 80 | 82–84 |
| Takım | 76 | 100 |
| Takvim | 98 | 97 |

Haberler ve Dünya sayfalarında en büyük öğe, sayfanın dinamik kısmıyla (kategori filtresi, canlı veriler) geldiği için LCP ölçümü hâlâ yüksek çıkıyor. Lighthouse bunu yavaş 4G bağlantı varsayımıyla hesaplıyor. Gerçek ziyaretçide bu öğe 0,5 saniye civarında görünüyor.

## Güvenlik notları

- Panel oturumu, `SESSION_SECRET` ile imzalanmış, `httpOnly` bir çerezde 12 saat tutulur. Her panel sayfası ve işlem oturumu sunucuda yeniden doğrular.
- Giriş denemeleri IP başına 15 dakikada 10, 2FA kodu denemeleri ayrıca hesap başına 15 dakikada 6 ile sınırlıdır.
- Kullanıcı ekleme, rol değişikliği, şifre/2FA sıfırlama ve silme sunucu günlüğüne `[admin-users]` satırı olarak yazılır.
- Hız sınırları sunucu belleğinde tutulur; tek sunucu için yeterlidir.
- Panel arama motorlarına kapalıdır (`noindex`, robots.txt).
- Yüklenen dosyaların türü içeriğinden kontrol edilir (yalnızca JPG/PNG/WebP, en fazla 4 MB); büyük görseller tarayıcıda 1600 piksele küçültülür.
- Site yalnızca zorunlu çerezler kullanır (dil tercihi, panel oturumu); bu yüzden çerez onay bandı gerekmez. Dışarıdan bir analitik/reklam aracı eklerseniz çerez politikasını güncelleyip onay bandı eklemelisiniz.
- İstatistik sayacı çerez kullanmaz ve kişisel veri saklamaz: yalnızca gün bazında sayfa, gelinen site ve cihaz türü toplamları tutulur. IP adresi kaydedilmez (yalnızca bellekteki hız sınırında kullanılır). "Takip etme" (DNT / GPC) tercihi açık ziyaretçiler, arama motoru botları ve panel sayfaları sayılmaz. Kayıt durum sayfalarının adresleri tek satırda toplanır. Bu yüzden "ziyaret" sayısı yaklaşıktır.
- Katılımcı bilgileri (telefon, acil durum kişisi) yalnızca panelde görünür; KVKK metninde kayıt amacı ayrıca yazılıdır.

## Yapı

```
server.js                 # Plesk/cPanel başlangıç dosyası
db/migrations/            # SQL şema dosyaları
scripts/                  # migrate, seed, admin:create
src/
  proxy.ts                # dil yönlendirmesi + panel koruması
  i18n/                   # dil ayarları ve sabit metinler (TR/EN)
  lib/                    # veritabanı, oturum, sorgular, e-posta, görsel, ayarlar
  components/             # site ve panel bileşenleri
  app/[lang]/             # site sayfaları
  app/admin/              # yönetim paneli
  app/api/                # API uçları
```

Sitedeki sabit metinler (ana sayfa sloganı, akademi adımları, takım tanıtımı vb.) `src/i18n/dictionaries/tr.ts` ve `en.ts` dosyalarındadır. Renkler ve animasyonlar `src/app/globals.css` içindedir.
