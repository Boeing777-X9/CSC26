import type { Metadata } from "next";
import "./globals.css";
import { RootProvider } from "fumadocs-ui/provider";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import GlobalShaderBackground from "@/components/layout/GlobalShaderBackground";

export const metadata: Metadata =
{
  title: "CYBER SPACE CLUB | Manipal University Jaipur",
  description: "The flagship student cybersecurity society at MUJ",
};

export default function RootLayout({
  children,
}:
{
  children: React.ReactNode;
})
{
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-black text-white font-sans antialiased relative">
        <GlobalShaderBackground />
        <RootProvider
          theme={{
            defaultTheme: "dark",
            enableSystem: false,
          }}
        >
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </RootProvider>
      </body>
    </html>
  );
}
