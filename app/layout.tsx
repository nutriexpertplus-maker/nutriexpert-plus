import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NutriExpert — Nutrição Funcional",
  description: "Seus exames, com o seu olhar funcional",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
