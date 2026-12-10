import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata = {
  title: "BanDori Fan Stage — Unofficial BanG Dream! Fan Community",
  description:
    "An unofficial, non-commercial fan community for BanG Dream! fans to share their favourite songs, goods and game moments.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <Header />
          <main className="container">{children}</main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
