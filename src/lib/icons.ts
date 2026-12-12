/** Icons a service can use. Keys are stored in services.icon. */
export const SERVICE_ICONS = {
  web: { label: "Monitör", path: "M4 5h16v11H4zM8 20h8M12 16v4" },
  cart: { label: "Sepet", path: "M3 4h2l2.4 11h10.2L20 8H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01" },
  code: { label: "Kod", path: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" },
  cloud: { label: "Bulut", path: "M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z" },
  chart: { label: "Grafik", path: "M4 19V5M4 19h16M8 15l4-4 3 3 5-6" },
  tool: { label: "Anahtar", path: "M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" },
  shield: { label: "Kalkan", path: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" },
  mobile: { label: "Mobil", path: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2" },
  mail: { label: "Zarf", path: "M4 6h16v12H4zM4 7l8 6 8-6" },
  spark: { label: "Yıldız", path: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" },
} as const;

export type ServiceIcon = keyof typeof SERVICE_ICONS;

export const isServiceIcon = (v: string): v is ServiceIcon => v in SERVICE_ICONS;

export const iconPath = (icon: string) => (isServiceIcon(icon) ? SERVICE_ICONS[icon] : SERVICE_ICONS.web).path;
