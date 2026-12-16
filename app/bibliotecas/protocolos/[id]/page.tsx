import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, Dna, Pill, ScrollText, Syringe } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import BotaoFavorito from "@/components/BotaoFavorito";
import { buscarAtivo, rotuloVia } from "@/lib/ativos";
import {
  PARAM_CATEGORIA_PROTOCOLO,
  ROTULO_CATEGORIA_PROTOCOLO,
  buscarProtocolo,
} from "@/lib/protocolos";

function Lista({ itens }: { itens: string[] }) {
  if (itens.length === 0) return <p className="nao-informado">Não informado no protocolo.</p>;
  return (
    <ul className="ficha-lista">
      {itens.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}
    </ul>
  );
}

export default async function ProtocoloPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ voltar?: string }>;
}) {
  const { id } = await params;
  const { voltar } = await searchParams;
  const protocolo = buscarProtocolo(id);
  if (!protocolo) notFound();

  // Origem da navegação: quando ela veio da ficha de um ativo, a seta
  // retorna para aquele ativo, já na aba Protocolos, para continuar olhando.
  const ativoOrigem = voltar ? buscarAtivo(voltar) : undefined;

  return (
    <PaginaInterna>
      {ativoOrigem ? (
        <Link className="voltar voltar-destaque" href={`/bibliotecas/ativos/${ativoOrigem.id}?aba=protocolos`}>
          <ArrowLeft size={18} aria-hidden /> Voltar para {ativoOrigem.nome}
          {ativoOrigem.via !== "oral" ? ` (apresentação ${rotuloVia(ativoOrigem.via).toLowerCase()})` : ""}
        </Link>
      ) : (
        <Link
          className="voltar"
          href={`/bibliotecas/protocolos?categoria=${PARAM_CATEGORIA_PROTOCOLO[protocolo.categoria_protocolo]}`}
        >
          <ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Protocolos ({ROTULO_CATEGORIA_PROTOCOLO[protocolo.categoria_protocolo]})
        </Link>
      )}

      <div className="ficha-cabecalho">
        <div>
          <h1>{protocolo.titulo}</h1>
          <p className="descricao">{protocolo.objetivo}</p>
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{protocolo.categoria}</span>
          <span className="selo">{ROTULO_CATEGORIA_PROTOCOLO[protocolo.categoria_protocolo]}</span>
          <span className="selo">{protocolo.forma}</span>
          <BotaoFavorito
            protocoloId={protocolo.id}
            categoria={protocolo.categoria_protocolo}
            comRotulo
          />
        </div>
      </div>

      <dl className="ficha-resumo">
        <div><dt>Objetivo</dt><dd>{protocolo.objetivo || "Não informado"}</dd></div>
        {protocolo.taxa_sucesso && (
          <div>
            <dt>Taxa de sucesso (como está na ficha)</dt>
            <dd>{protocolo.taxa_sucesso}</dd>
          </div>
        )}
        <div><dt>Modo de uso</dt><dd>{protocolo.modo_de_uso || "Não informado"}</dd></div>
        <div>
          <dt><Clock3 size={14} aria-hidden /> Duração total</dt>
          <dd>{protocolo.duracao ?? "Não informada no documento"}</dd>
        </div>
      </dl>

      <section className="painel">
        <h2>
          {protocolo.categoria_protocolo === "injetavel" ? (
            <Syringe size={19} aria-hidden />
          ) : protocolo.categoria_protocolo === "peptideo" ? (
            <Dna size={19} aria-hidden />
          ) : (
            <Pill size={19} aria-hidden />
          )}{" "}
          Ativos e dosagens ({protocolo.composicao.length})
        </h2>
        <p>
          Clique em um ativo para abrir a ficha completa dele.
          {protocolo.categoria_protocolo === "injetavel" &&
            " Item com selo de conferência ainda não tem link: o casamento com a ficha do ativo aguarda a sua decisão, sem fusão silenciosa."}
          {protocolo.categoria_protocolo === "peptideo" &&
            " A ficha recebida lista os ativos sem dose, via nem frequência por item; nada foi inventado — ver conferência pendente abaixo."}
        </p>
        <ul className="composicao-lista">
          {protocolo.composicao.map((item, i) => (
            <li key={`${item.ativo_nome}-${i}`} className="composicao-item">
              <span className="composicao-ativo">
                {item.ativo_id ? (
                  <Link className="link-acao" href={`/bibliotecas/ativos/${item.ativo_id}`}>{item.ativo_nome}</Link>
                ) : (
                  <span>
                    {item.ativo_nome}{" "}
                    <span className="selo selo-incompleta">
                      {item.pendencia_casamento ? "conferência pendente — sem link" : "sem ficha na biblioteca"}
                    </span>
                  </span>
                )}
                {item.ativo_nome_original !== item.ativo_nome && (
                  <span className="composicao-original">na ficha do protocolo: {item.ativo_nome_original}</span>
                )}
                {(item.via || item.frequencia) && (
                  <span className="composicao-via">
                    {[item.via && `Via: ${item.via}`, item.frequencia && `Frequência: ${item.frequencia}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
                {item.pendencia_casamento && item.nota_casamento && (
                  <span className="composicao-nota">{item.nota_casamento}</span>
                )}
              </span>
              <span className="composicao-dose">
                {item.dose}
                {/ampola/i.test(item.dose) && (
                  <span className="selo selo-incompleta">ampola sem concentração</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="ficha-grade">
        <section className="ficha-bloco">
          <h3>Benefícios esperados</h3>
          <Lista itens={protocolo.beneficios} />
        </section>
        <section className="ficha-bloco">
          <h3>Avisos e monitoramento</h3>
          <Lista itens={protocolo.monitoramento} />
        </section>
        <section className="ficha-bloco">
          <h3>Contraindicações</h3>
          <Lista itens={protocolo.contraindicacoes} />
        </section>
      </div>

      {protocolo.pendencias && protocolo.pendencias.length > 0 && (
        <section className="painel painel-pendencias">
          <h2>Conferência pendente — decidir depois</h2>
          <p className="dose-legenda">
            Estes pontos vieram assim da fonte e nenhuma versão foi escolhida
            na importação; ficam em aberto para a proprietária decidir.
          </p>
          <Lista itens={protocolo.pendencias} />
        </section>
      )}

      <div className="painel painel-prescrever">
        <button type="button" className="botao-primario" disabled>
          <ScrollText size={17} aria-hidden /> Prescrever
        </button>
        <span className="nota-honesta">A prescrição para pacientes entra em uma próxima etapa; por enquanto, este botão fica desativado.</span>
      </div>
    </PaginaInterna>
  );
}
