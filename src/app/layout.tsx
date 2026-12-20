import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PwaProvider } from "@/components/PwaProvider";
import { Navbar } from "@/components/Navbar";
import { BreakingTicker } from "@/components/BreakingTicker";
import { Footer } from "@/components/Footer";
import { Splash } from "@/components/Splash";
import { WelcomeAudio } from "@/components/WelcomeAudio";
import { getDataAdapter } from "@/lib/storage";

export async function generateMetadata(): Promise<Metadata> {
  const db = await getDataAdapter().readAll();
  const favicon = db.settings.faviconUrl || "/icons/icon.svg";
  return {
    title: {
      default: `${db.settings.siteName} | Abu Khalifa Live`,
      template: `%s | ${db.settings.siteName}`,
    },
    description:
      "المنصة الإخبارية والخدمية والتجارية الأولى لمدينة أبو خليفة بمحافظة الإسماعيلية — أخبار المدينة، دليل المشروعات والمحلات، أسعار الذهب والدولار، الطقس، والخريطة التفاعلية.",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: db.settings.siteName,
    },
    icons: {
      icon: favicon,
      shortcut: favicon,
      apple: favicon,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0A192F",
  width: "device-width",
  initialScale: 1,
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const db = await getDataAdapter().readAll();
  const faviconHref = db.settings.faviconUrl || "/icons/icon.svg";

  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className="h-full antialiased dark"
      data-palette="night"
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('ak_theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.dataset.palette='day';}else{document.documentElement.classList.add('dark');document.documentElement.dataset.palette='night';}}catch(e){}",
          }}
        />
        <link rel="icon" href={faviconHref} />
        <link rel="shortcut icon" href={faviconHref} />
        <link rel="apple-touch-icon" href={faviconHref} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=Tajawal:wght@400;500;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#F8FAFC] dark:bg-[#060E1A] text-[#0A192F] dark:text-slate-100 transition-colors">
        <ThemeProvider>
          <Splash />
          <WelcomeAudio />
          <PwaProvider>
            <Navbar
              siteName={db.settings.siteName}
              logoUrl={db.settings.logoUrl}
              logoShortText={db.settings.logoShortText}
            />
            <BreakingTicker items={db.breakingNews} />
            <main className="flex-1">{children}</main>
            <Footer settings={db.settings} />
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
