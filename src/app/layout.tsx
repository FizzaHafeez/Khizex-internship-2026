import type { Metadata } from "next";
import { Fraunces, Sora, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { CartProvider } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", weight: ["500", "600"] });
const body = Sora({ subsets: ["latin"], variable: "--font-body", weight: ["300", "400", "500", "600"] });
const tag = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-tag", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Verdura — Fresh groceries, delivered",
  description: "A neighbourhood grocer, online. Fresh produce, dairy, bakery and pantry staples delivered the same day.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }): Promise<JSX.Element> {
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${tag.variable}`}>
      <body className="flex min-h-screen flex-col">
        <CartProvider isAuthenticated={user !== null}>
          <Navbar user={user} />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
