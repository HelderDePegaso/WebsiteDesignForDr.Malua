import type { Metadata } from "next";
import ArtigosClient from "@/components/ArtigosClient";

export const metadata: Metadata = {
  title: "Artigos sobre Saúde Mental | Dr. José Malua",
  description: "Reflexões clínicas, evidência científica e recursos práticos sobre psicologia, bem-estar emocional e desenvolvimento pessoal.",
};

export default function ArtigosPage() {
  return <ArtigosClient />;
}
