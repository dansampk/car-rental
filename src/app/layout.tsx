import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { BUSINESS_NAME, SITE_URL } from "@/lib/env";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BUSINESS_NAME} | Luxury, SUV and everyday car hire in Karachi`, template: `%s | ${BUSINESS_NAME}` },
  description: "Rent a car in Karachi, from everyday hatchbacks to Land Cruisers and executive saloons. Clear daily rates in PKR and simple booking requests.",
  applicationName: BUSINESS_NAME,
  openGraph: { type: "website", siteName: BUSINESS_NAME, locale: "en_PK" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0c0d0f", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <body>
        {/* Enables the hidden starting states in globals.css before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        {children}
      </body>
    </html>
  );
}
