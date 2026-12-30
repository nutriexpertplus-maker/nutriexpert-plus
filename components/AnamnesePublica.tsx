"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Send } from "lucide-react";
import {
  SECOES_ANAMNESE,
  progressoAnamnese,
  type RespostaAnamnese,
} from "@/lib/anamnese";
import PerguntasAnamnese from "@/components/PerguntasAnamnese";
import { pontuarDirigidos, pontuarQrm } from "@/lib/qrm";
import { BlocoDirigidos, BlocoQrm } from "@/components/QuestionariosQrm";

/**
 * Ordem da página pública: QRM pontuado primeiro (antes da
 * consulta, como no curso), depois as seções da anamnese completa
 * e, por último, os questionários dirigidos opcionais.
 */
const ETAPAS_PUBLICAS = [
  { id: "qrm", titulo: "QRM pontuado" },
  ...SECOES_ANAMNESE.map((secao) => ({ id: secao.id, titulo: secao.titulo })),
  { id: "dirigidos", titulo: "Questionários dirigidos (opcionais)" },
];

/**
 * Página pública do link de anamnese: o paciente preenche sem login,
 * seção a seção, com progresso. O rascunho fica salvo neste
 * navegador até o envio; depois de enviar, o link é encerrado
 * (uso único) e as respostas vão para revisão da profissional.
 */

type Estado =
  | { tipo: "carregando" }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "formulario"; primeiroNome: string }
  | { tipo: "enviado" };

export default function AnamnesePublica({ token }: { token: string }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [secaoIndice, setSecaoIndice] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, RespostaAnamnese>>({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const chaveRascunho = `anamnese-publica:${token}`;

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const resposta = await fetch(`/api/anamnese/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const dados = (await resposta.json().catch(() => ({}))) as {
          primeiroNome?: string;
          erro?: string;
        };
        if (!ativo) return;
        if (!resposta.ok) {
          setEstado({
            tipo: "recusado",
            mensagem: dados.erro ?? "Este link de anamnese não está disponível.",
          });
          return;
        }
        try {
          const rascunho = window.localStorage.getItem(chaveRascunho);
          if (rascunho) {
            const salvo = JSON.parse(rascunho) as Record<string, RespostaAnamnese>;
            if (salvo && typeof salvo === "object") setRespostas(salvo);
          }
        } catch {
          // Rascunho ilegível: começa do zero, sem travar.
        }
        setEstado({ tipo: "formulario", primeiroNome: dados.primeiroNome ?? "" });
      } catch {
        if (ativo) {
          setEstado({
            tipo: "recusado",
            mensagem: "Não foi possível abrir o link agora. Confira a conexão e tente de novo.",
          });
        }
      }
    })();
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const progresso = useMemo(
    () => progressoAnamnese({ versao: 1, respostas }),
    [respostas],
  );
  const etapa = ETAPAS_PUBLICAS[secaoIndice];
  const secao = SECOES_ANAMNESE.find((item) => item.id === etapa.id);
  const ultimaSecao = secaoIndice === ETAPAS_PUBLICAS.length - 1;
  const qrm = useMemo(() => pontuarQrm(respostas), [respostas]);
  const dirigidosRespondidos = useMemo(
    () => pontuarDirigidos(respostas).filter((d) => d.respondido).length,
    [respostas],
  );
  const algumaResposta =
    progresso.respondidas > 0 || qrm.respondidos > 0 || dirigidosRespondidos > 0;

  function definir(id: string, valor: RespostaAnamnese) {
    setErro(null);
    setRespostas((atual) => {
      const proximas = { ...atual, [id]: valor };
      try {
        window.localStorage.setItem(chaveRascunho, JSON.stringify(proximas));
      } catch {
        // Sem espaço/permissão no navegador: segue sem rascunho.
      }
      return proximas;
    });
  }

  async function enviar() {
    if (!algumaResposta) {
      setErro("Responda ao menos uma pergunta antes de enviar.");
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch(`/api/anamnese/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ respostas }),
      });
      const dados = (await resposta.json().catch(() => ({}))) as { erro?: string };
      if (!resposta.ok) {
        setErro(dados.erro ?? "Não foi possível enviar agora. Tente de novo em instantes.");
        return;
      }
      try {
        window.localStorage.removeItem(chaveRascunho);
      } catch {
        // Nada a fazer: o envio já foi concluído.
      }
      setEstado({ tipo: "enviado" });
    } catch {
      setErro("Não foi possível enviar agora. Confira a conexão e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  if (estado.tipo === "carregando") {
    return <p className="descricao">Abrindo sua anamnese...</p>;
  }

  if (estado.tipo === "recusado") {
    return (
      <section className="ficha-secao anamnese-publica-cartao">
        <h2>Link indisponível</h2>
        <p>{estado.mensagem}</p>
      </section>
    );
  }

  if (estado.tipo === "enviado") {
    return (
      <section className="ficha-secao anamnese-publica-cartao">
        <CheckCircle2 size={40} aria-hidden className="anamnese-publica-sucesso" />
        <h2>Anamnese enviada. Obrigado!</h2>
        <p>
          Suas respostas foram recebidas e serão revisadas antes da consulta.
          Este link já foi encerrado e não precisa ser usado de novo.
        </p>
      </section>
    );
  }

  return (
    <section className="ficha-secao anamnese-publica-cartao">
      <h2>
        <ClipboardList size={22} aria-hidden /> Sua anamnese
      </h2>
      <p className="descricao">
        {estado.primeiroNome ? `Olá, ${estado.primeiroNome}! ` : "Olá! "}
        Responda com calma, seção a seção. Não precisa responder tudo de uma vez:
        o que você preencher fica salvo neste aparelho até o envio.
      </p>
      <p className="descricao">
        {progresso.respondidas} de {progresso.total} perguntas da anamnese
        respondidas ({progresso.percentual}%)
        {qrm.respondido ? ` · QRM: ${qrm.respondidos}/${qrm.totalItens} itens` : ""}
        {dirigidosRespondidos ? ` · ${dirigidosRespondidos} questionário(s) dirigido(s)` : ""}
      </p>
      <div
        className="anamnese-progresso"
        role="progressbar"
        aria-valuenow={progresso.percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso da anamnese"
      >
        <span style={{ width: `${progresso.percentual}%` }} />
      </div>

      <div className="abas anamnese-abas" role="tablist" aria-label="Seções da anamnese">
        {ETAPAS_PUBLICAS.map((item, indice) => {
          const dadosSecao = progresso.secoes.find((s) => s.id === item.id);
          const secaoAnamnese = SECOES_ANAMNESE.find((s) => s.id === item.id);
          const contador =
            item.id === "qrm"
              ? `${qrm.respondidos}/${qrm.totalItens}`
              : item.id === "dirigidos"
                ? `${dirigidosRespondidos}/5`
                : `${dadosSecao?.respondidas ?? 0}/${secaoAnamnese?.perguntas.length ?? 0}`;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={secaoIndice === indice}
              className={secaoIndice === indice ? "aba ativa" : "aba"}
              onClick={() => setSecaoIndice(indice)}
            >
              {item.titulo} ({contador})
            </button>
          );
        })}
      </div>

      <h3 className="anamnese-secao-titulo">
        Etapa {secaoIndice + 1} de {ETAPAS_PUBLICAS.length}: {etapa.titulo}
      </h3>
      {etapa.id === "qrm" ? (
        <BlocoQrm respostas={respostas} aoDefinir={definir} />
      ) : etapa.id === "dirigidos" ? (
        <BlocoDirigidos respostas={respostas} aoDefinir={definir} />
      ) : secao ? (
        <>
          <p className="form-dica">{secao.descricao}</p>
          <PerguntasAnamnese secao={secao} respostas={respostas} aoDefinir={definir} />
        </>
      ) : null}

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      <div className="anamnese-publica-navegacao">
        <button
          type="button"
          className="botao-secundario"
          onClick={() => setSecaoIndice((indice) => Math.max(0, indice - 1))}
          disabled={secaoIndice === 0 || enviando}
        >
          <ArrowLeft size={16} aria-hidden /> Anterior
        </button>
        {!ultimaSecao ? (
          <button
            type="button"
            className="botao-primario"
            onClick={() =>
              setSecaoIndice((indice) => Math.min(ETAPAS_PUBLICAS.length - 1, indice + 1))
            }
            disabled={enviando}
          >
            Próxima seção <ArrowRight size={16} aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            className="botao-primario"
            onClick={() => void enviar()}
            disabled={enviando}
          >
            <Send size={16} aria-hidden /> {enviando ? "Enviando..." : "Enviar anamnese"}
          </button>
        )}
      </div>
      {!ultimaSecao && (
        <p className="form-dica">
          Pode enviar antes de terminar todas as seções pelo botão na última seção;
          o que já respondeu fica salvo neste aparelho.
        </p>
      )}
    </section>
  );
}
