import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "700", "800"] });
const body = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Superheroes Holiday Challenge | Masjid Al-ameen",
  description: "Track your child's holiday tasks, reach KSh 5,000 and become a Champion of Al-ameen.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1b4d" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: { background: "#0b1b4d", color: "#ffffff", fontWeight: 600, borderRadius: "12px", padding: "12px 16px" },
            success: { iconTheme: { primary: "#f5b71c", secondary: "#0b1b4d" } },
          }}
        />
      </body>
    </html>
  );
}
