import Link from "next/link";
import { Pill, ScrollText } from "lucide-react";

/** Alternância entre as duas bibliotecas: Ativos e Protocolos. */
export default function AbasBibliotecas({ ativa }: { ativa: "ativos" | "protocolos" }) {
  return (
    <nav className="abas" aria-label="Bibliotecas">
      <Link href="/bibliotecas" className={`aba${ativa === "ativos" ? " ativa" : ""}`} aria-current={ativa === "ativos" ? "page" : undefined}>
        <Pill size={17} aria-hidden /> Ativos
      </Link>
      <Link href="/bibliotecas/protocolos" className={`aba${ativa === "protocolos" ? " ativa" : ""}`} aria-current={ativa === "protocolos" ? "page" : undefined}>
        <ScrollText size={17} aria-hidden /> Protocolos
      </Link>
    </nav>
  );
}
