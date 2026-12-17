import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const cairoArabic = localFont({
  src: [
    {
      path: "./fonts/cairo/cairo-arabic-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-arabic-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-arabic-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-arabic-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-arabic-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-cairo-arabic",
  display: "swap",
  adjustFontFallback: false,
});

const cairoLatin = localFont({
  src: [
    {
      path: "./fonts/cairo/cairo-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/cairo/cairo-latin-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-cairo-latin",
  display: "swap",
});

const tajawalArabic = localFont({
  src: [
    {
      path: "./fonts/tajawal/tajawal-arabic-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-arabic-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-arabic-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-arabic-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-tajawal-arabic",
  display: "swap",
  adjustFontFallback: false,
});

const tajawalLatin = localFont({
  src: [
    {
      path: "./fonts/tajawal/tajawal-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/tajawal/tajawal-latin-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-tajawal-latin",
  display: "swap",
});

export const metadata: Metadata = {
  title: "رفيقي التونسي | المعلّم الذكي لتبسيط الدروس",
  description:
    "تطبيق تعليمي ذكي مخصص للتلاميذ في تونس (السادسة ابتدائي، الثامنة أساسي، الأولى ثانوي) لتبسيط الدروس وحل التمارين بالذكاء الاصطناعي.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairoLatin.variable} ${cairoArabic.variable} ${tajawalLatin.variable} ${tajawalArabic.variable}`}
    >
      <body className="min-h-screen bg-[#f4f7f6] text-[#132a2e] antialiased selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
