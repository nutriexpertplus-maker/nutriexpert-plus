import Link from "next/link";
import { FlaskConical, Pill, ScrollText } from "lucide-react";

/** Alternância entre as bibliotecas: Ativos, Protocolos e Marcadores. */
export default function AbasBibliotecas({
  ativa,
}: {
  ativa: "ativos" | "protocolos" | "marcadores";
}) {
  return (
    <nav className="abas" aria-label="Bibliotecas">
      <Link href="/bibliotecas" className={`aba${ativa === "ativos" ? " ativa" : ""}`} aria-current={ativa === "ativos" ? "page" : undefined}>
        <Pill size={17} aria-hidden /> Ativos
      </Link>
      <Link href="/bibliotecas/protocolos" className={`aba${ativa === "protocolos" ? " ativa" : ""}`} aria-current={ativa === "protocolos" ? "page" : undefined}>
        <ScrollText size={17} aria-hidden /> Protocolos
      </Link>
      <Link href="/bibliotecas/marcadores" className={`aba${ativa === "marcadores" ? " ativa" : ""}`} aria-current={ativa === "marcadores" ? "page" : undefined}>
        <FlaskConical size={17} aria-hidden /> Marcadores
      </Link>
    </nav>
  );
}
