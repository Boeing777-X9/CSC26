import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  JetBrains_Mono,
  Orbitron,
  Chakra_Petch,
} from "next/font/google";
import "./globals.css";
import { RootProvider } from "fumadocs-ui/provider";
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
  description: "The flagship student cybersecurity society at MUJ",
  openGraph: {
    title: "CYBER SPACE CLUB | Manipal University Jaipur",
    description: "The flagship student cybersecurity society at MUJ — CTFs, workshops and hackathons.",
    url: "/",
    siteName: "Cyber Space Club, MUJ",
    type: "website",
    images: [{ url: "/images/csc-3d-shield.png", width: 1024, height: 1011, alt: "Cyber Space Club shield" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CYBER SPACE CLUB | Manipal University Jaipur",
    description: "The flagship student cybersecurity society at MUJ — CTFs, workshops and hackathons.",
    images: ["/images/csc-3d-shield.png"],
  },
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
        <GlobalShaderBackground />
        <RootProvider
          theme={{
            defaultTheme: "dark",
            enableSystem: false,
          }}
        >
          <Navbar />
          <div className="flex-1 min-w-0">{children}</div>
          <Footer />
        </RootProvider>
      </body>
    </html>
  );
}
