import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { siteUrl } from "@/lib/seo";
import "./globals.css";

const sora = localFont({
  src: [
    { path: "./fonts/sora-300.ttf", weight: "300", style: "normal" },
    { path: "./fonts/sora-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/sora-500.ttf", weight: "500", style: "normal" },
    { path: "./fonts/sora-600.ttf", weight: "600", style: "normal" },
    { path: "./fonts/sora-700.ttf", weight: "700", style: "normal" },
    { path: "./fonts/sora-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-sora",
  display: "swap",
});

const geistMono = localFont({
  src: [
    { path: "./fonts/geist-mono-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/geist-mono-500.ttf", weight: "500", style: "normal" },
  ],
  variable: "--font-geist-mono",
  display: "swap",
});

const googleTagManagerId =
  process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-5HX3G3HM";

// ─── Metadata ──────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sobaltech — Software, IT and AI Solutions",
    template: "%s",
  },
  description:
    "Sobaltech is a global software and technology partner providing web, mobile, IT, cybersecurity, cloud, networking, data, and AI solutions for businesses worldwide.",
  applicationName: "Sobaltech",
  category: "technology",
  classification: "Software development and IT services",
  keywords: [
    "Sobaltech",
    "web development",
    "digital agency",
    "Next.js",
    "TypeScript",
    "mobile apps",
    "software development",
    "UI/UX design",
    "digital transformation",
    "global software company",
    "technology partner worldwide",
    "software development Africa",
    "software development Ghana",
  ],
  authors: [{ name: "Sobaltech", url: siteUrl }],
  creator: "Sobaltech",
  publisher: "Sobaltech",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Sobaltech",
    title: "Sobaltech — Building Digital Excellence",
    description:
      "Full-service digital agency specializing in modern web development, mobile apps, and digital transformation.",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Sobaltech — Building Digital Excellence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sobaltech — Building Digital Excellence",
    description:
      "Full-service digital agency specializing in modern web development, mobile apps, and digital transformation.",
    images: [`${siteUrl}/og-image.png`],
    creator: "@coder_sobal",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

// ─── Root Layout ───────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sora.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen bg-background font-sans antialiased">
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${googleTagManagerId}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${googleTagManagerId}');
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "Sobaltech",
                legalName: "Sobaltech",
                url: "https://www.sobaltech.com",
                email: "sobal@sobaltech.com",
                logo: "https://www.sobaltech.com/logo.png",
                description:
                  "A Ghana-registered global technology company delivering software, IT, cloud, cybersecurity, and AI solutions to businesses worldwide.",
                address: {
                  "@type": "PostalAddress",
                  addressRegion: "Greater Accra",
                  addressLocality: "Baatsonaa, Spintex, Accra",
                  addressCountry: "GH",
                },
                sameAs: [
                  "https://github.com/samuel355",
                  "https://www.linkedin.com/in/samuel-osei-adu-8460aa168",
                  "https://x.com/coder_sobal",
                ],
                areaServed: ["Worldwide", "Africa", "Ghana"],
                knowsAbout: [
                  "Software development",
                  "Web development",
                  "Mobile app development",
                  "Artificial intelligence",
                  "Cloud computing",
                  "Cybersecurity",
                  "IT consulting",
                ],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "Sobaltech",
                url: "https://www.sobaltech.com",
                inLanguage: "en-GH",
              },
            ]),
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
