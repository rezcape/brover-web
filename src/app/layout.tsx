import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BroverStoreProvider } from "@/lib/store";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "BROVER — Deteksi Dini Kesehatan Ayam Broiler",
  description:
    "Aplikasi pemantauan kesehatan ayam broiler, deteksi suara ngorok & feses abnormal, serta mikroklimat kandang berbasis Hybrid Edge-Cloud.",
};

export const viewport: Viewport = {
  themeColor: "#1d4a36",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh antialiased">
        <BroverStoreProvider>
          <AppShell>{children}</AppShell>
        </BroverStoreProvider>
      </body>
    </html>
  );
}
