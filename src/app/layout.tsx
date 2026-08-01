import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "Dr. José Malua — Psicólogo Clínico · Lisboa",
  description:
    "Psicólogo clínico com 12 anos de experiência, especializado em ansiedade, depressão, trauma e desenvolvimento pessoal. Consultas presenciais em Lisboa e online.",
  keywords: ["psicólogo", "psicologia clínica", "Lisboa", "ansiedade", "depressão", "terapia"],
  openGraph: {
    title: "Dr. José Malua — Psicólogo Clínico",
    description: "Um espaço de escuta, sem julgamentos. Consultas em Lisboa e online.",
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
          <main className="pt-16">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
