import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import "./globals.css";

// Fontes da identidade visual da Versão 1.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--fonte-titulo", display: "swap" });

export const metadata: Metadata = {
  title: "NutriExpert — Nutrição Funcional",
  description: "Seus exames, com o seu olhar funcional",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${jakarta.variable} ${sora.variable}`}>
      <body>{children}</body>
    </html>
  );
}
