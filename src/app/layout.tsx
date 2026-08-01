import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "Dr. José Malua — Psicólogo Clínico · Luanda",
  description:
    "Psicólogo clínico com 12 anos de experiência, especializado em ansiedade, depressão, trauma e desenvolvimento pessoal. Consultas presenciais em Luanda e online.",
  keywords: ["psicólogo", "psicologia clínica", "Luanda", "ansiedade", "depressão", "terapia"],
  openGraph: {
    title: "Dr. José Malua — Psicólogo Clínico",
    description: "Um espaço de escuta, sem julgamentos. Consultas em Luanda e online.",
    locale: "pt_PT",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt">
      <body>
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
