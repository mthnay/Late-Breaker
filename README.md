# Late Breaker — Web Hizmetleri Sitesi

İki dilli (TR / EN) web hizmetleri sitesi, API'si ve yönetim paneli.
**Next.js 16 · Tailwind CSS 4 · TypeScript · PostgreSQL**

- Hizmetler veritabanında tutulur ve panelden düzenlenir; değişiklik kaydedildiği anda sitede görünür.
- İletişim formundan gelen talepler veritabanına kaydedilir ve panelden takip edilir.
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
- `NEXT_PUBLIC_SITE_URL`: ör. `https://www.alanadiniz.com`
- `NEXT_PUBLIC_CONTACT_EMAIL`: sitede görünecek e-posta adresi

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
| `contact_requests` | İletişim formu talepleri (durum: `new`, `read`, `archived`) |
| `admin_users` | Panel kullanıcıları (şifreler scrypt ile saklanır) |
| `schema_migrations` | Uygulanan migration dosyaları |

Şema değişikliği için `db/migrations/` içine sıradaki numarayla yeni bir `.sql` dosyası ekleyin (ör. `002_...sql`) ve `npm run db:migrate` çalıştırın.

## API

| Uç nokta | Açıklama |
| --- | --- |
| `GET /api/health` | Uygulama ve veritabanı durumu (veritabanına ulaşılamazsa `503`) |
| `GET /api/services?lang=tr\|en` | Yayındaki hizmetler (JSON) |
| `POST /api/contact` | İletişim formu: `{ name, email, company?, service, budget?, message, consent, locale? }` |

`/api/contact` alanları doğrular (hatalı alanlar `422` ile döner), hizmetin veritabanında yayında olup olmadığını kontrol eder, aynı IP'den 10 dakikada en fazla 5 istek kabul eder (`429`), bot tuzağı içerir ve talebi `contact_requests` tablosuna yazar. `CONTACT_WEBHOOK_URL` tanımlıysa bir kopyasını oraya da gönderir.

## Güvenlik notları

- Panel oturumu, `SESSION_SECRET` ile imzalanmış, `httpOnly` bir çerezde 12 saat tutulur. Her panel sayfası ve işlem oturumu sunucuda yeniden doğrular.
- Giriş denemeleri IP başına 15 dakikada 10 ile sınırlıdır.
- Hız sınırları sunucu belleğinde tutulur; tek sunucu için yeterlidir.
- Panel arama motorlarına kapalıdır (`noindex`).

## Yapı

```
server.js                 # Plesk/cPanel başlangıç dosyası
db/migrations/            # SQL şema dosyaları
scripts/                  # migrate, seed, admin:create
src/
  proxy.ts                # dil yönlendirmesi + panel koruması
  i18n/                   # dil ayarları ve sabit metinler (TR/EN)
  lib/                    # veritabanı, oturum, hizmet/talep sorguları, doğrulama
  components/             # site ve panel bileşenleri
  app/[lang]/             # site sayfaları
  app/admin/              # yönetim paneli
  app/api/                # API uçları
```

Sitedeki sabit metinler (başlıklar, süreç, hakkımızda vb.) `src/i18n/dictionaries/tr.ts` ve `en.ts` dosyalarındadır.
