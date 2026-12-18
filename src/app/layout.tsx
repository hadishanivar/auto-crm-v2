import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import "./globals.css";
import "./ui-refresh.css";

export const metadata: Metadata = {
  title: "اتو CRM | پنل مدیریت نمایشگاه خودرو",
  description: "اتو CRM؛ پنل ثبت و مدیریت خودروهای نمایشگاه شامل مشخصات، وضعیت فنی، قیمت، مدارک، مخاطبان، تصاویر و ویدیوها.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
