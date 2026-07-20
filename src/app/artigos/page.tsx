import type { Metadata } from "next";
import { ARTIGOS } from "@/lib/artigos";
import ArtigosClient from "@/components/ArtigosClient";

export const metadata: Metadata = {
  title: "Artigos sobre Saúde Mental | Dr. José Malua",
  description: "Reflexões clínicas, evidência científica e recursos práticos sobre psicologia, bem-estar emocional e desenvolvimento pessoal.",
};

export default function ArtigosPage() {
  const destaque = ARTIGOS.find((a) => a.destaque);
  return <ArtigosClient destaque={destaque} />;
}
