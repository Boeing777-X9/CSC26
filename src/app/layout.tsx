import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  JetBrains_Mono,
  Orbitron,
  Chakra_Petch,
} from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import GlobalShaderBackground from "@/components/layout/GlobalShaderBackground";

const spaceGrotesk = Space_Grotesk(
{
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono(
{
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const orbitron = Orbitron(
{
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-orbitron",
  display: "swap",
});

const chakraPetch = Chakra_Petch(
{
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-chakra-petch",
  display: "swap",
});

export const metadata: Metadata =
{
  metadataBase: new URL("https://csc-26.vercel.app"),
  title: "CYBER SPACE CLUB | Manipal University Jaipur",
  description:
    "Cyber Space Club at Manipal University Jaipur (MUJ) — student-led cybersecurity society hosting CTFs, workshops, hackathons, and security research.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "CYBER SPACE CLUB | Manipal University Jaipur",
    description:
      "Cyber Space Club at Manipal University Jaipur (MUJ) — student-led cybersecurity society hosting CTFs, workshops, hackathons, and security research.",
    url: "/",
    siteName: "Cyber Space Club, MUJ",
    type: "website",
    images: [{ url: "/images/csc-3d-shield.png", width: 1024, height: 1011, alt: "Cyber Space Club shield" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CYBER SPACE CLUB | Manipal University Jaipur",
    description:
      "Cyber Space Club at Manipal University Jaipur (MUJ) — student-led cybersecurity society hosting CTFs, workshops, hackathons, and security research.",
    images: ["/images/csc-3d-shield.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://csc-26.vercel.app/#organization",
      name: "Cyber Space Club, Manipal University Jaipur",
      alternateName: "CSC MUJ",
      url: "https://csc-26.vercel.app",
      logo: "https://csc-26.vercel.app/images/csc-3d-shield.png",
      description:
        "Cyber Space Club at Manipal University Jaipur (MUJ) — student-led cybersecurity society hosting CTFs, workshops, hackathons, and security research.",
      parentOrganization: {
        "@type": "CollegeOrUniversity",
        name: "Manipal University Jaipur",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://csc-26.vercel.app/#website",
      url: "https://csc-26.vercel.app",
      name: "CYBER SPACE CLUB | Manipal University Jaipur",
      publisher: {
        "@id": "https://csc-26.vercel.app/#organization",
      },
    },
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090a0f",
};

export default function RootLayout({
  children,
}:
{
  children: React.ReactNode;
})
{
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${orbitron.variable} ${chakraPetch.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-black text-white font-sans antialiased relative overflow-x-clip">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <GlobalShaderBackground />
        <Navbar />
        <div className="flex-1 min-w-0">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
