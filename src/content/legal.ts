import type { Locale } from "@/i18n/config";
import type { Settings } from "@/lib/settings-schema";

export type LegalDoc = {
  title: string;
  intro: string;
  sections: { heading: string; paragraphs?: string[]; items?: string[] }[];
};

type Ctx = { company: string; address: string; email: string };

function context(s: Settings, siteName: string): Ctx {
  return {
    company: s.legal_name || siteName,
    address: s.address.replace(/\s*\n\s*/g, ", "),
    email: s.contact_email,
  };
}

/* ---------------- KVKK aydınlatma metni / Privacy notice ---------------- */

function privacyTr({ company, address, email }: Ctx): LegalDoc {
  return {
    title: "KVKK Aydınlatma Metni",
    intro: `Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi uyarınca, web sitemiz üzerinden paylaştığınız kişisel verilerin nasıl işlendiği hakkında sizi bilgilendirmek amacıyla hazırlanmıştır.`,
    sections: [
      {
        heading: "1. Veri sorumlusu",
        paragraphs: [
          `Kişisel verileriniz, veri sorumlusu sıfatıyla ${company}${address ? ` (${address})` : ""} tarafından işlenmektedir.`,
        ],
      },
      {
        heading: "2. İşlenen kişisel veriler",
        items: [
          "Kimlik ve iletişim bilgileri: ad soyad, e-posta adresi, telefon numarası (isteğe bağlı), kulüp veya şirket adı",
          "Talep bilgileri: talep konusu (program, sponsorluk, basın vb.), araç ve sürüş deneyimi bilgisi (isteğe bağlı), mesajınız",
          "İşlem güvenliği bilgileri: IP adresi, talebin gönderildiği tarih ve saat",
          "Bülten aboneliği: e-posta adresiniz, dil tercihiniz, abonelik ve onay tarihi (yalnızca bültene kendiniz kaydolursanız)",
          "Etkinlik kaydı: ad soyad, e-posta, telefon, araç bilgisi, pist deneyimi, acil durumda aranacak kişinin adı ve telefonu, notunuz, ödeme durumu ve tutarı (yalnızca online kayıt olursanız)",
        ],
      },
      {
        heading: "3. İşleme amaçları",
        items: [
          "Talebinizi değerlendirmek, size dönüş yapmak ve teklif hazırlamak",
          "Sizinle iletişim kurmak ve görüşme sürecini yürütmek",
          "Açık rızanızla abone olduysanız; yarış takvimi, sonuçlar ve etkinlik duyurularını içeren bülteni göndermek",
          "Etkinlik kaydınızı almak, kontenjanı yönetmek, havale/EFT ödemenizi eşleştirmek, size kayıt durumunuzla ilgili e-posta göndermek ve etkinlik sırasında acil bir durumda yakınınıza ulaşmak",
          "Web sitesinin ve form altyapısının güvenliğini sağlamak, kötüye kullanımı önlemek",
          "Mevzuattan kaynaklanan yükümlülükleri yerine getirmek",
        ],
      },
      {
        heading: "4. Toplama yöntemi ve hukuki sebepler",
        paragraphs: [
          "Kişisel verileriniz, web sitemizdeki iletişim formu aracılığıyla elektronik ortamda, doğrudan sizden toplanmaktadır.",
          "Verileriniz KVKK'nın 5. maddesinin 2. fıkrasında yer alan; bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (c bendi), veri sorumlusunun hukuki yükümlülüğünü yerine getirebilmesi (ç bendi) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla veri sorumlusunun meşru menfaatleri (f bendi) hukuki sebeplerine dayanılarak işlenmektedir.",
          "Bülten aboneliği için e-posta adresiniz yalnızca açık rızanıza (KVKK m. 5/1) dayanılarak işlenir. Abonelik, adresinize gönderilen onay e-postasındaki bağlantıyla onaylandığında başlar; 7 gün içinde onaylanmayan kayıtlar silinir. Rızanızı her bültendeki kişisel bağlantıyla dilediğiniz an geri alabilirsiniz; bu durumda adresiniz listeden silinir.",
        ],
      },
      {
        heading: "5. Aktarım",
        paragraphs: [
          "Kişisel verileriniz, yukarıdaki amaçlarla sınırlı olarak; web sitesinin barındırıldığı sunucu hizmeti sağlayıcısına ve bildirim e-postalarının iletildiği e-posta hizmet sağlayıcısına, ayrıca yasal bir talep olması halinde yetkili kamu kurum ve kuruluşlarına aktarılabilir. Verileriniz bunların dışında üçüncü kişilerle paylaşılmaz; abone olduğunuz bülten dışında pazarlama amacıyla kullanılmaz.",
        ],
      },
      {
        heading: "6. Saklama süresi",
        paragraphs: [
          "Kişisel verileriniz, işleme amacının gerektirdiği süre ve ilgili mevzuatta öngörülen süreler boyunca saklanır; sürenin sona ermesiyle silinir, yok edilir veya anonim hale getirilir.",
        ],
      },
      {
        heading: "7. Haklarınız",
        paragraphs: ["KVKK'nın 11. maddesi uyarınca veri sorumlusuna başvurarak:"],
        items: [
          "Kişisel verilerinizin işlenip işlenmediğini öğrenme,",
          "İşlenmişse buna ilişkin bilgi talep etme,",
          "İşlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme,",
          "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,",
          "Eksik veya yanlış işlenmişse düzeltilmesini isteme,",
          "KVKK'nın 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,",
          "Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,",
          "Münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,",
          "Kanuna aykırı işlenmesi sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.",
        ],
      },
      {
        heading: "8. Başvuru",
        paragraphs: [
          `Haklarınıza ilişkin taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak${email ? ` ${email} adresine e-posta göndererek veya` : ""} yazılı olarak${address ? ` ${address} adresine` : ""} iletebilirsiniz. Başvurunuz en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`,
        ],
      },
    ],
  };
}

function privacyEn({ company, address, email }: Ctx): LegalDoc {
  return {
    title: "Privacy Notice",
    intro:
      "This notice explains how we process the personal data you share through our website, in line with the Turkish Personal Data Protection Law No. 6698 (\"KVKK\").",
    sections: [
      {
        heading: "1. Data controller",
        paragraphs: [`Your personal data is processed by ${company}${address ? ` (${address})` : ""} as the data controller.`],
      },
      {
        heading: "2. Data we process",
        items: [
          "Identity and contact details: full name, email address, phone number (optional), club or company name",
          "Request details: topic of your request (programme, sponsorship, press, etc.), vehicle and riding/driving experience (optional), your message",
          "Security data: IP address, date and time of the request",
          "Newsletter: your email address, language, sign-up and confirmation dates (only if you subscribe yourself)",
          "Event registration: full name, email, phone, vehicle, track experience, the name and phone of your emergency contact, your note, payment status and amount (only if you register online)",
        ],
      },
      {
        heading: "3. Purposes",
        items: [
          "Reviewing your request, getting back to you and preparing a quote",
          "Communicating with you during the process",
          "If you subscribed with your consent, sending the newsletter with the race calendar, results and event announcements",
          "Taking your event registration, managing places, matching your bank transfer, emailing you about your registration and reaching your emergency contact if something happens at the event",
          "Keeping the website and its forms secure and preventing abuse",
          "Complying with legal obligations",
        ],
      },
      {
        heading: "4. Collection method and legal basis",
        paragraphs: [
          "Your data is collected electronically, directly from you, through the contact form on our website.",
          "It is processed under Article 5(2) of the KVKK: where it is directly necessary for entering into or performing a contract (c), to comply with a legal obligation (ç), and for our legitimate interests provided this does not harm your fundamental rights and freedoms (f).",
          "Your email address is processed for the newsletter only on the basis of your explicit consent (KVKK Art. 5(1)). The subscription starts only once you confirm it with the link in the confirmation e-mail; sign-ups not confirmed within 7 days are deleted. You can withdraw it at any time with the personal link in every newsletter; your address is then deleted from the list.",
        ],
      },
      {
        heading: "5. Transfers",
        paragraphs: [
          "Limited to the purposes above, your data may be shared with our hosting provider and email service provider, and with competent public authorities where legally required. It is not shared with other third parties or used for marketing, apart from the newsletter you subscribed to.",
        ],
      },
      {
        heading: "6. Retention",
        paragraphs: [
          "We keep your data only for as long as the purpose requires and for any period required by law, after which it is deleted, destroyed or anonymised.",
        ],
      },
      {
        heading: "7. Your rights",
        paragraphs: ["Under Article 11 of the KVKK you have the right to:"],
        items: [
          "learn whether your personal data is processed, and request information about it,",
          "learn the purpose of processing and whether it is used accordingly,",
          "know the third parties in Turkey or abroad to whom it is transferred,",
          "request correction of incomplete or inaccurate data,",
          "request deletion or destruction under the conditions of Article 7,",
          "request that corrections or deletions be notified to third parties the data was transferred to,",
          "object to a result against you arising solely from automated analysis,",
          "claim compensation for damages caused by unlawful processing.",
        ],
      },
      {
        heading: "8. Contact",
        paragraphs: [
          `You can send requests about your rights${email ? ` by email to ${email} or` : ""} in writing${address ? ` to ${address}` : ""}. We respond free of charge within 30 days at the latest.`,
        ],
      },
    ],
  };
}

/* ---------------- Çerez politikası / Cookie policy ---------------- */

function cookiesTr({ company }: Ctx): LegalDoc {
  return {
    title: "Çerez Politikası",
    intro: `${company} olarak web sitemizde yalnızca sitenin çalışması için gerekli olan çerezleri kullanıyoruz. Analiz, reklam veya takip amaçlı çerez kullanmıyoruz.`,
    sections: [
      {
        heading: "Kullandığımız çerezler",
        items: [
          "NEXT_LOCALE: Seçtiğiniz dili (Türkçe/İngilizce) hatırlar. Süresi: 1 yıl. Yalnızca dil değiştirdiğinizde oluşturulur.",
          "lb_admin: Yalnızca site yöneticisinin yönetim paneline girişini sürdürür. Ziyaretçiler için oluşturulmaz. Süresi: 12 saat.",
        ],
      },
      {
        heading: "Tarayıcıda saklanan tercihler",
        items: [
          "Tema (açık/koyu) ve saat dilimi (Türkiye saati / kendi saatiniz) tercihiniz, yalnızca siz değiştirdiğinizde tarayıcınızın yerel depolamasında tutulur ve sunucuya gönderilmez.",
          "Haberlerdeki videolar, siz oynat düğmesine basana kadar yüklenmez; YouTube videoları gizlilik odaklı youtube-nocookie.com adresinden açılır.",
          "F1 · MotoGP sayfasındaki takvim, puan durumu ve haber başlıkları dış kaynaklardan sitenin sunucusu tarafından alınır; tarayıcınız bu kaynaklara bağlanmaz ve onlara hiçbir ziyaretçi bilgisi gönderilmez. Bir haber başlığına tıkladığınızda ilgili yayıncının sitesine geçersiniz.",
          "Ziyaret istatistikleri çerez kullanılmadan tutulur: her sayfa görüntülemesinde yalnızca sayfa adresi, geldiğiniz sitenin adı ve cihaz türü (telefon/tablet/bilgisayar) günlük toplamlara eklenir. IP adresiniz kaydedilmez, size bir kimlik verilmez ve tarayıcınızda hiçbir şey saklanmaz. Tarayıcınızda \"takip etme\" (Do Not Track / GPC) açıksa hiç sayılmazsınız.",
        ],
      },
      {
        heading: "Çerezleri yönetme",
        paragraphs: [
          "Bu çerezler zorunlu nitelikte olduğundan ayrıca onayınız alınmaz. Dilerseniz tarayıcı ayarlarınızdan çerezleri silebilir veya engelleyebilirsiniz; bu durumda dil tercihiniz hatırlanmaz.",
        ],
      },
    ],
  };
}

function cookiesEn({ company }: Ctx): LegalDoc {
  return {
    title: "Cookie Policy",
    intro: `At ${company} we only use cookies that are necessary for the website to work. We do not use analytics, advertising or tracking cookies.`,
    sections: [
      {
        heading: "Cookies we use",
        items: [
          "NEXT_LOCALE: Remembers your language (Turkish/English). Duration: 1 year. Only set when you switch language.",
          "lb_admin: Keeps the site administrator signed in to the admin panel. Never set for visitors. Duration: 12 hours.",
        ],
      },
      {
        heading: "Preferences stored in your browser",
        items: [
          "Your theme (light/dark) and time zone (Turkey time / your own) choices are kept in your browser's local storage only when you change them, and are never sent to the server.",
          "Videos in news posts are not loaded until you press play; YouTube videos open from the privacy-enhanced youtube-nocookie.com.",
          "Calendars, standings and headlines on the F1 · MotoGP page are fetched by the site's server; your browser does not connect to those sources and no visitor data is sent to them. Clicking a headline takes you to the publisher's site.",
          "Visit statistics are kept without cookies: each page view only adds the page address, the name of the site you came from and your device type (phone/tablet/computer) to daily totals. Your IP address is not stored, you are given no identifier and nothing is saved in your browser. If your browser sends Do Not Track or GPC, you are not counted at all.",
        ],
      },
      {
        heading: "Managing cookies",
        paragraphs: [
          "As these cookies are strictly necessary, we do not ask for separate consent. You can delete or block cookies in your browser settings; your language preference will then not be remembered.",
        ],
      },
    ],
  };
}

export function getLegalDoc(kind: "privacy" | "cookies", lang: Locale, settings: Settings, siteName: string) {
  const ctx = context(settings, siteName);
  if (kind === "privacy") return lang === "tr" ? privacyTr(ctx) : privacyEn(ctx);
  return lang === "tr" ? cookiesTr(ctx) : cookiesEn(ctx);
}
