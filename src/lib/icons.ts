/** Icons a program can use (24×24, stroked). Keys are stored in services.icon. */
export const SERVICE_ICONS = {
  helmet: { label: "Kask", path: "M3 16a9 9 0 0 1 18 0v2H9l-6-2zM12 11h9M3.5 13H10l2-2" },
  flag: { label: "Bayrak", path: "M5 21V4M5 4h14l-2.5 4L19 12H5M9 4v8M13 4v8M5 8h12" },
  wheel: { label: "Direksiyon", path: "M12 3a9 9 0 1 0 .01 0M3.3 11h5.2l1.5 2h4l1.5-2h5.2M12 13v8" },
  moto: { label: "Motosiklet", path: "M5.5 18.5a3 3 0 1 0 0-.01M18.5 18.5a3 3 0 1 0 0-.01M5.5 15.5 9 10h5l4.5 5.5M9 10 8 7H5M14 10l2-3h3" },
  car: { label: "Otomobil", path: "M3 17v-4l2.5-5h13L21 13v4zM3 13h18M5 17v2.5M19 17v2.5M7 15h.01M17 15h.01" },
  trophy: { label: "Kupa", path: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.8 4M16 6h3.5a3.5 3.5 0 0 1-3.8 4M12 13v4M8 21h8M9.5 17h5v4h-5z" },
  stopwatch: { label: "Kronometre", path: "M12 4a9 9 0 1 0 .01 0M12 8v5l3 2M9 1.5h6M19 5l1.5-1.5" },
  gauge: { label: "Gösterge", path: "M3.5 18a9 9 0 1 1 17 0M12 17l4.5-6M12 17h.01M6.5 13.5h1M12 8.5v1M16.5 13.5h1" },
  tire: { label: "Lastik", path: "M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 3v5M12 16v5M3 12h5M16 12h5" },
  users: { label: "Grup", path: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20.5a6.5 6.5 0 0 1 13 0M16 4.2a3.5 3.5 0 0 1 0 6.6M21.5 20.5a6.5 6.5 0 0 0-4-6" },
  calendar: { label: "Takvim", path: "M4 6h16v15H4zM4 10.5h16M8.5 3v5M15.5 3v5M8 14.5h.01M12 14.5h.01M16 14.5h.01" },
  tool: { label: "Anahtar", path: "M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" },
  camera: { label: "Kamera", path: "M3.5 8h3.5l2-3h6l2 3h3.5v12h-17zM12 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" },
  spark: { label: "Yıldız", path: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" },
} as const;

export type ServiceIcon = keyof typeof SERVICE_ICONS;

export const isServiceIcon = (v: string): v is ServiceIcon => v in SERVICE_ICONS;

export const iconPath = (icon: string) => (isServiceIcon(icon) ? SERVICE_ICONS[icon] : SERVICE_ICONS.flag).path;
