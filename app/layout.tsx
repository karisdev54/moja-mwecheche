import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import MotionProvider from "@/components/MotionProvider";
import RegisterSW from "@/components/RegisterSW";
import BottomNav from "@/components/BottomNav";
import Toaster from "@/components/Toaster";
import AdminToaster from "@/components/AdminToaster";
import SuspensionGate from "@/components/SuspensionGate";
import OfflineGate from "@/components/OfflineGate";
import DialogHost from "@/components/DialogHost";
import { Suspense } from "react";
import NavTracker from "@/components/NavTracker";
import { Analytics } from "@vercel/analytics/next"
import NotificationListener from "@/components/NotificationListener";
import PushSync from "@/components/PushSync";
import MfaGate from "@/components/MfaGate";
import ErrorReporter from "@/components/ErrorReporter";
import { ALLOW_INDEXING, BRAND, DESCRIPTION, SITE, TAGLINE } from "@/lib/site";
import ConsentBanner from "@/components/ConsentBanner";


const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KEY AND GO",
  description: "Hire a verified driver for any task or occasion.",
  applicationName: "KEY AND GO",
  appleWebApp: { capable: true, title: "KEY AND GO", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
  metadataBase: new URL(SITE),
  openGraph: {
    type: "website",
    siteName: BRAND,
    locale: "en_KE",
    title: `${BRAND} | ${TAGLINE}`,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: `${BRAND} | ${TAGLINE}`, description: DESCRIPTION },
  robots: ALLOW_INDEXING ? { index: true, follow: true } : { index: false, follow: false },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4338ca" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
};

const themeScript = `(function(){try{var p=localStorage.getItem('theme');var d=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <OfflineGate />
          <RegisterSW />
          <Toaster />
          <AdminToaster />
          <Analytics />
          <NotificationListener />
          <PushSync />
          <ErrorReporter />
          <ConsentBanner />
          <Suspense fallback={null}>
            <SuspensionGate />
          </Suspense>
          <DialogHost />
          {children}
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
          <Suspense fallback={null}>
            <NavTracker />
          </Suspense>

          <Suspense fallback={null}>
            <MfaGate />
          </Suspense>
        </MotionProvider>
      </body>
    </html>
  );
}