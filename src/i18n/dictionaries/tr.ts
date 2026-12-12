const tr = {
  meta: {
    title: "Late Breaker — Web Hizmetleri",
    description:
      "Web sitesi, e-ticaret, API ve bulut altyapısı: fikirden yayına kadar uçtan uca web hizmetleri.",
  },
  nav: {
    home: "Ana Sayfa",
    services: "Hizmetler",
    about: "Hakkımızda",
    contact: "İletişim",
    cta: "Teklif Al",
    switchLanguage: "English",
    menu: "Menü",
  },
  hero: {
    eyebrow: "Web hizmetleri stüdyosu",
    title: "Fikrinizi hızlı, güvenli ve ölçeklenebilir bir web ürününe dönüştürüyoruz.",
    subtitle:
      "Kurumsal sitelerden e-ticarete, özel API'lerden bulut altyapısına kadar tüm süreci tek ekiple yönetiyoruz.",
    primary: "Projenizi konuşalım",
    secondary: "Hizmetleri incele",
  },
  services: {
    title: "Hizmetlerimiz",
    subtitle: "İhtiyacınıza göre tek bir hizmet ya da uçtan uca paket.",
    more: "Tüm hizmetler",
    items: [
      {
        slug: "web-development",
        title: "Web Tasarım & Geliştirme",
        summary: "Hızlı, erişilebilir ve SEO uyumlu kurumsal siteler ve web uygulamaları.",
        features: ["Özel arayüz tasarımı", "Next.js / React", "Mobil uyumlu", "İçerik yönetimi (CMS)"],
      },
      {
        slug: "e-commerce",
        title: "E-Ticaret Çözümleri",
        summary: "Ödeme, kargo ve stok entegrasyonlarıyla satışa hazır online mağazalar.",
        features: ["Sanal POS entegrasyonu", "Ürün & stok yönetimi", "Kampanya altyapısı", "Pazaryeri entegrasyonu"],
      },
      {
        slug: "api-development",
        title: "API & Backend Geliştirme",
        summary: "Mobil ve web uygulamalarınız için güvenli, belgelenmiş REST ve GraphQL servisleri.",
        features: ["REST / GraphQL", "Kimlik doğrulama", "OpenAPI dokümantasyonu", "Üçüncü parti entegrasyonlar"],
      },
      {
        slug: "cloud-hosting",
        title: "Bulut & Hosting",
        summary: "Otomatik ölçeklenen, izlenen ve yedeklenen bulut altyapısı kurulumu.",
        features: ["AWS / Vercel / Docker", "CI/CD hatları", "SSL & CDN", "Yedekleme ve izleme"],
      },
      {
        slug: "seo-performance",
        title: "SEO & Performans",
        summary: "Core Web Vitals iyileştirmeleri ve teknik SEO ile daha fazla görünürlük.",
        features: ["Teknik SEO denetimi", "Hız optimizasyonu", "Yapısal veri", "Analitik kurulumu"],
      },
      {
        slug: "maintenance",
        title: "Bakım & Destek",
        summary: "Güncellemeler, güvenlik yamaları ve sürekli iyileştirme ile sorunsuz çalışma.",
        features: ["Güvenlik güncellemeleri", "Uptime takibi", "Aylık raporlama", "Öncelikli destek"],
      },
    ],
  },
  process: {
    title: "Nasıl çalışıyoruz?",
    steps: [
      { title: "Keşif", text: "Hedeflerinizi, kullanıcılarınızı ve teknik gereksinimleri birlikte netleştiriyoruz." },
      { title: "Tasarım", text: "Arayüz ve mimariyi tasarlayıp onayınıza sunuyoruz." },
      { title: "Geliştirme", text: "Kısa sprintlerle geliştiriyor, her adımda test ediyoruz." },
      { title: "Yayın & Destek", text: "Canlıya alıyor, izliyor ve büyümenize göre iyileştiriyoruz." },
    ],
  },
  why: {
    title: "Neden biz?",
    items: [
      { title: "Tek ekip, uçtan uca", text: "Tasarım, yazılım ve altyapı aynı ekipte; iletişim kaybı yok." },
      { title: "Şeffaf süreç", text: "Haftalık demo ve açık yol haritası ile her zaman nerede olduğunuzu bilirsiniz." },
      { title: "Modern teknoloji", text: "Uzun ömürlü, bakımı kolay ve güvenli teknolojiler kullanıyoruz." },
    ],
  },
  cta: {
    title: "Yeni bir proje mi planlıyorsunuz?",
    text: "Birkaç cümleyle anlatın, 1 iş günü içinde size dönüş yapalım.",
    button: "Teklif iste",
  },
  about: {
    title: "Hakkımızda",
    lead: "Late Breaker, işletmelerin dijitalde hızlı ve sağlam ilerlemesine yardım eden bir web hizmetleri ekibidir.",
    body: [
      "Her projeye işin amacını anlayarak başlıyoruz: kimin için, neyi çözmek için ve nasıl ölçeceğiz?",
      "Ardından doğru teknolojiyi seçip ürünü küçük adımlarla, sizin geri bildiriminizle büyütüyoruz.",
    ],
    valuesTitle: "Değerlerimiz",
    values: ["Açıklık", "Kalite", "Sürdürülebilirlik", "Kullanıcı odaklılık"],
  },
  contact: {
    title: "İletişim",
    subtitle: "Projenizden bahsedin; size en uygun çözümü birlikte belirleyelim.",
    form: {
      name: "Ad Soyad",
      email: "E-posta",
      company: "Şirket (opsiyonel)",
      service: "İlgilendiğiniz hizmet",
      servicePlaceholder: "Seçiniz",
      budget: "Tahmini bütçe",
      budgets: ["Belirsiz", "< 50.000 ₺", "50.000 – 150.000 ₺", "150.000 ₺ +"],
      message: "Mesajınız",
      consent: "Bilgilerimin bu talep için işlenmesini kabul ediyorum.",
      submit: "Gönder",
      sending: "Gönderiliyor…",
      success: "Teşekkürler! Mesajınız alındı, en kısa sürede dönüş yapacağız.",
      error: "Bir şeyler ters gitti. Lütfen bilgileri kontrol edip tekrar deneyin.",
      rateLimited: "Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin.",
    },
    errors: {
      name: "Lütfen adınızı girin (2–100 karakter).",
      email: "Geçerli bir e-posta adresi girin.",
      service: "Lütfen bir hizmet seçin.",
      message: "Mesaj 10–5000 karakter olmalı.",
      consent: "Devam etmek için onay vermelisiniz.",
    },
    infoTitle: "Diğer kanallar",
    emailLabel: "E-posta",
    hoursLabel: "Çalışma saatleri",
    hours: "Hafta içi 09:00 – 18:00",
  },
  footer: {
    rights: "Tüm hakları saklıdır.",
    api: "API",
  },
  notFound: {
    title: "Sayfa bulunamadı",
    text: "Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.",
    back: "Ana sayfaya dön",
  },
};

export default tr;
export type Dictionary = typeof tr;
