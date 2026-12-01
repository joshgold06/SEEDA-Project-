import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/Toast";
import { AuthProvider } from "@/lib/AuthContext";
import { FiltersProvider } from "@/lib/filters";
import { ResearchQueueProvider } from "@/lib/research/queue";
import { SettingsProvider } from "@/lib/settings";
import { StoreProvider } from "@/lib/store";
import { ThemeProvider } from "@/lib/theme";
import { THEME_INIT_SCRIPT } from "@/lib/themeScript";
import { WeightsProvider } from "@/lib/weights";

const DESCRIPTION = "EPCMst watches public records and news across Western Canada and Ontario, scores each capital project for SEEDA's specialist network, finds who owns and builds it, and drafts the first email for review.";

export const metadata: Metadata = {
  // Link previews need full addresses; the preview image itself is app/opengraph-image.tsx.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://epcmst.vercel.app"),
  title: "EPCMst: find capital projects before the RFP",
  description: DESCRIPTION,
  openGraph: { title: "EPCMst: find capital projects before the RFP", description: DESCRIPTION, url: "/", siteName: "EPCMst", type: "website", locale: "en_CA" },
  twitter: { card: "summary_large_image", title: "EPCMst: find capital projects before the RFP", description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the init script sets data-theme before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <ThemeProvider>
          <AuthProvider>
            <SettingsProvider>
              <StoreProvider>
                <WeightsProvider>
                  <ToastProvider>
                    <FiltersProvider>
                      <ResearchQueueProvider>
                        <AppShell>{children}</AppShell>
                      </ResearchQueueProvider>
                    </FiltersProvider>
                  </ToastProvider>
                </WeightsProvider>
              </StoreProvider>
            </SettingsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
