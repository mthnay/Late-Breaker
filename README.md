# Late Breaker — Web Hizmetleri Sitesi

İki dilli (TR / EN) web hizmetleri tanıtım sitesi ve API'si. **Next.js 16 (App Router) + Tailwind CSS 4 + TypeScript.**

## Başlangıç

```bash
npm install
cp .env.example .env.local   # isteğe bağlı
npm run dev                  # http://localhost:3000
```

`npm run build && npm start` ile production modunda çalıştırılır.

## Sayfalar

| Yol | İçerik |
| --- | --- |
| `/tr`, `/en` | Ana sayfa: hero, hizmetler, süreç, neden biz, CTA |
| `/[lang]/services` | Hizmet detayları |
| `/[lang]/about` | Hakkımızda |
| `/[lang]/contact` | Teklif / iletişim formu |

Dil öneki olmayan istekler (`/`, `/services`…) `src/proxy.ts` tarafından yönlendirilir: önce `NEXT_LOCALE` çerezi, sonra tarayıcının `Accept-Language` başlığı, varsayılan `tr`.

## API

| Uç nokta | Açıklama |
| --- | --- |
| `GET /api/health` | Sağlık kontrolü |
| `GET /api/services?lang=tr\|en` | Hizmet kataloğu (JSON) |
| `POST /api/contact` | İletişim formu. Gövde: `{ name, email, company?, service, budget?, message, consent, locale? }` |

`/api/contact`:
- Alanları doğrular (`src/lib/contact.ts`, form ile aynı kurallar), hatalı alanları `422` ile döner.
- IP başına 10 dakikada 5 istek sınırı vardır (`429`). Sınır bellekte tutulur; birden çok sunucu için Redis gibi bir depoya taşınmalı.
- Botlar için gizli bir honeypot alanı içerir.
- `CONTACT_WEBHOOK_URL` tanımlıysa talebi oraya JSON olarak iletir, tanımlı değilse sunucu loguna yazar.

## İçerik düzenleme

Tüm metinler `src/i18n/dictionaries/tr.ts` ve `en.ts` dosyalarında. İngilizce sözlük Türkçe sözlüğün tipine bağlı, bu yüzden eksik bir çeviri derleme hatası verir.

## Yapı

```
src/
  proxy.ts                 # dil yönlendirmesi
  i18n/                    # dil ayarları ve sözlükler
  lib/                     # form doğrulama, rate limit, site ayarları
  components/              # Header, Footer, ContactForm, ServiceCard…
  app/[lang]/              # sayfalar (kök layout burada)
  app/api/                 # API uçları
```
