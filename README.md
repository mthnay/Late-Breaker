# Late Breaker — Web Hizmetleri Sitesi

İki dilli (TR / EN) web hizmetleri sitesi, API'si ve yönetim paneli.
**Next.js 16 · Tailwind CSS 4 · TypeScript · PostgreSQL**

- **Hizmetler** ve **projeler (referanslar)** veritabanında tutulur, panelden düzenlenir; değişiklik kaydedildiği anda sitede görünür.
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
npm run setup     # tabloları oluşturur + varsayılan hizmetleri ekler
npm run build     # siteyi derler
```

Son olarak **Restart App** düğmesine basın.

### 5. Yönetici hesabı

SSH erişiminiz varsa proje klasöründe şunu çalıştırın (şifre sorulur):

```bash
npm run admin:create -- admin
```

SSH yoksa Plesk'te geçici olarak `ADMIN_PASSWORD` ortam değişkenini ekleyin, **Run script** ile `admin:create -- admin` çalıştırın, ardından değişkeni silin.
Aynı komut mevcut bir kullanıcının şifresini sıfırlamak için de kullanılır.

Panel adresi: `https://alanadiniz.com/admin`

### 6. İlk ayarlar (panelden)

1. **Ayarlar:** e-posta, telefon, WhatsApp, adres, sosyal medya, yasal şirket unvanı ve bildirim e-postasını girin. **Test e-postası gönder** ile SMTP'yi deneyin.
2. **Projeler:** referans çalışmalarınızı görselleriyle ekleyin. "Ana sayfada öne çıkar" işaretlileri ana sayfada görünür (hiç yoksa o bölüm gizlenir).
3. **Hizmetler:** metinleri kendi hizmetlerinize göre düzenleyin.
4. **KVKK metni:** `/tr/privacy` sayfasındaki metin genel bir şablondur ve ayarlardaki unvan/adresle doldurulur. Yayına almadan önce bir hukukçuya kontrol ettirmenizi öneririz (metin `src/content/legal.ts` içinde).

### Güncelleme

Yeni kodu yükledikten sonra: **NPM install** → `npm run db:migrate` → `npm run build` → **Restart App**.

> cPanel kullanıyorsanız adımlar aynıdır: **Setup Node.js App** ekranında başlangıç dosyası olarak `server.js` seçin.

---

## Geliştirme ortamı

```bash
npm install
cp .env.example .env          # DATABASE_URL ve SESSION_SECRET'i doldurun
npm run setup                 # tablolar + varsayılan hizmetler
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
| `npm run db:seed` | Varsayılan 6 hizmeti ekler (var olanlara dokunmaz) |
| `npm run setup` | migrate + seed |
| `npm run admin:create -- <ad>` | Yönetici ekler / şifresini sıfırlar |

## Veritabanı

| Tablo | İçerik |
| --- | --- |
| `services` | Hizmetler (TR/EN başlık, özet, özellikler, ikon, sıra, yayında mı) |
| `projects` | Projeler / referanslar (TR/EN metinler, müşteri, yıl, etiketler, görsel, öne çıkan) |
| `media` | Yüklenen görseller (veritabanında saklanır; yedeklemeye dahildir, yeniden yüklemede kaybolmaz) |
| `site_settings` | Panelden düzenlenen site ayarları |
| `contact_requests` | İletişim formu talepleri (durum: `new`, `read`, `archived`) |
| `admin_users` | Panel kullanıcıları (şifreler scrypt ile saklanır) |
| `schema_migrations` | Uygulanan migration dosyaları |

Şema değişikliği için `db/migrations/` içine sıradaki numarayla yeni bir `.sql` dosyası ekleyin (ör. `002_...sql`) ve `npm run db:migrate` çalıştırın.

## API

| Uç nokta | Açıklama |
| --- | --- |
| `GET /api/health` | Uygulama ve veritabanı durumu (veritabanına ulaşılamazsa `503`) |
| `GET /api/services?lang=tr\|en` | Yayındaki hizmetler (JSON) |
| `GET /media/<id>` | Yüklenen görsel (kalıcı önbellekli) |
| `GET /sitemap.xml`, `/robots.txt` | Arama motorları için |
| `POST /api/contact` | İletişim formu: `{ name, email, company?, service, budget?, message, consent, locale? }` |

`/api/contact` alanları doğrular (hatalı alanlar `422` ile döner), hizmetin veritabanında yayında olup olmadığını kontrol eder, aynı IP'den 10 dakikada en fazla 5 istek kabul eder (`429`), bot tuzağı içerir ve talebi `contact_requests` tablosuna yazar. Yanıt gönderildikten sonra SMTP ayarlıysa size bildirim e-postası atar (e-postayı yanıtlamak doğrudan müşteriye gider) ve `CONTACT_WEBHOOK_URL` tanımlıysa bir kopyasını oraya gönderir.

## Güvenlik notları

- Panel oturumu, `SESSION_SECRET` ile imzalanmış, `httpOnly` bir çerezde 12 saat tutulur. Her panel sayfası ve işlem oturumu sunucuda yeniden doğrular.
- Giriş denemeleri IP başına 15 dakikada 10 ile sınırlıdır.
- Hız sınırları sunucu belleğinde tutulur; tek sunucu için yeterlidir.
- Panel arama motorlarına kapalıdır (`noindex`, robots.txt).
- Yüklenen dosyaların türü içeriğinden kontrol edilir (yalnızca JPG/PNG/WebP, en fazla 4 MB); büyük görseller tarayıcıda 1600 piksele küçültülür.
- Site yalnızca zorunlu çerezler kullanır (dil tercihi, panel oturumu); bu yüzden çerez onay bandı gerekmez. Analitik/reklam aracı eklerseniz çerez politikasını güncelleyip onay bandı eklemelisiniz.

## Yapı

```
server.js                 # Plesk/cPanel başlangıç dosyası
db/migrations/            # SQL şema dosyaları
scripts/                  # migrate, seed, admin:create
src/
  proxy.ts                # dil yönlendirmesi + panel koruması
  i18n/                   # dil ayarları ve sabit metinler (TR/EN)
  content/legal.ts        # KVKK ve çerez politikası metinleri
  lib/                    # veritabanı, oturum, sorgular, e-posta, görsel, ayarlar
  components/             # site ve panel bileşenleri
  app/[lang]/             # site sayfaları
  app/admin/              # yönetim paneli
  app/api/                # API uçları
```

Sitedeki sabit metinler (başlıklar, süreç, hakkımızda vb.) `src/i18n/dictionaries/tr.ts` ve `en.ts` dosyalarındadır.
