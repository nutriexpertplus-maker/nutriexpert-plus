"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Mail, MessageCircle, Send, Trash2, X } from "lucide-react";
import {
  ROTULO_STATUS_LINK,
  respostasPorSecao,
  situacaoLinkAnamnese,
  type AnamneseLink,
} from "@/lib/anamnese-link";
import { formatarData, type Paciente } from "@/lib/fase-b";
import {
  aplicarRespostasAnamnese,
  criarLinkAnamnese,
  descartarRespostasAnamnese,
  listarLinksAnamnese,
  revogarLinkAnamnese,
} from "@/lib/anamnese-link-dados";

/**
 * Link público de anamnese na ficha do paciente: a profissional
 * gera o link (validade de 7 dias, uso único), copia ou compartilha
 * por WhatsApp/e-mail — o sistema não envia nada sozinho —, revoga
 * link aguardando e revisa as respostas recebidas antes de aplicar
 * à anamnese. Nada entra na ficha sem ela aplicar.
 */
export default function AnamneseLinkPaciente({
  paciente,
  aoSalvar,
}: {
  paciente: Paciente;
  aoSalvar: (paciente: Paciente) => void;
}) {
  const [links, setLinks] = useState<AnamneseLink[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [urlGerada, setUrlGerada] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [revisando, setRevisando] = useState<string | null>(null);
  const [descartando, setDescartando] = useState<AnamneseLink | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarLinksAnamnese(paciente.id)
      .then((lista) => {
        if (ativo) setLinks(lista);
      })
      .catch((e) => {
        if (ativo) {
          setErro(e instanceof Error ? e.message : "Não foi possível carregar os links.");
          setLinks([]);
        }
      });
    return () => {
      ativo = false;
    };
  }, [paciente.id]);

  async function recarregar() {
    setLinks(await listarLinksAnamnese(paciente.id));
  }

  async function gerar() {
    setOcupado(true);
    setErro(null);
    setAviso(null);
    setCopiado(false);
    try {
      const { url } = await criarLinkAnamnese(paciente.id);
      setUrlGerada(url);
      await recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o link.");
    } finally {
      setOcupado(false);
    }
  }

  async function copiar() {
    if (!urlGerada) return;
    try {
      await navigator.clipboard.writeText(urlGerada);
      setCopiado(true);
    } catch {
      setErro("Não foi possível copiar automaticamente. Selecione o link e copie manualmente.");
    }
  }

  async function revogar(link: AnamneseLink) {
    setOcupado(true);
    setErro(null);
    try {
      await revogarLinkAnamnese(link.id);
      await recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível revogar o link.");
    } finally {
      setOcupado(false);
    }
  }

  async function aplicar(link: AnamneseLink) {
    setOcupado(true);
    setErro(null);
    try {
      const atualizado = await aplicarRespostasAnamnese(paciente, link);
      aoSalvar(atualizado);
      setRevisando(null);
      setAviso("Respostas aplicadas à anamnese completa e ao resumo.");
      await recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível aplicar as respostas.");
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarDescarte() {
    if (!descartando) return;
    setOcupado(true);
    setErro(null);
    try {
      await descartarRespostasAnamnese(descartando.id);
      setDescartando(null);
      setRevisando(null);
      await recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível descartar as respostas.");
    } finally {
      setOcupado(false);
    }
  }

  const mensagem = urlGerada
    ? `Olá! Para adiantar nossa conversa, preencha sua anamnese neste link (leva alguns minutos, sem precisar de senha): ${urlGerada}`
    : "";

  return (
    <section className="ficha-secao" aria-labelledby="anamnese-link-titulo">
      <h3 id="anamnese-link-titulo">
        <Send size={19} aria-hidden /> Enviar anamnese ao paciente
      </h3>
      <p className="descricao">
        Gere um link único para {paciente.nome.split(" ")[0]} preencher a anamnese
        completa sem login. Vale por 7 dias, só pode ser respondido uma vez e as
        respostas voltam para cá, para você revisar antes de aplicar à ficha.
      </p>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}
      {aviso && <p className="form-dica">{aviso}</p>}

      <button type="button" className="botao-primario" onClick={() => void gerar()} disabled={ocupado}>
        <Link2 size={16} aria-hidden /> {ocupado ? "Gerando..." : "Gerar link de anamnese"}
      </button>

      {urlGerada && (
        <div className="link-anamnese-gerado">
          <label className="filtro">
            <span>Link gerado — copie agora, ele não fica salvo para mostrar de novo</span>
            <input type="text" readOnly value={urlGerada} onFocus={(e) => e.target.select()} />
          </label>
          <span className="card-acoes-botoes">
            <button type="button" className="botao-secundario" onClick={() => void copiar()}>
              {copiado ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              {copiado ? "Copiado" : "Copiar link"}
            </button>
            <a
              className="botao-secundario"
              href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} aria-hidden /> WhatsApp
            </a>
            <a
              className="botao-secundario"
              href={`mailto:?subject=${encodeURIComponent("Sua anamnese — NutriExpert")}&body=${encodeURIComponent(mensagem)}`}
            >
              <Mail size={16} aria-hidden /> E-mail
            </a>
          </span>
          <p className="form-dica">
            O sistema não envia nada sozinho: o link abre no seu WhatsApp ou e-mail
            para você conferir e enviar.
          </p>
        </div>
      )}

      {links === null ? (
        <p className="descricao">Carregando links...</p>
      ) : links.length === 0 ? (
        <p className="descricao">Nenhum link gerado ainda para esta pessoa.</p>
      ) : (
        <ul className="ficha-lista historico-lista">
          {links.map((link) => {
            const situacao = situacaoLinkAnamnese(link);
            const secoes = situacao === "respondido" ? respostasPorSecao(link.respostas) : [];
            const totalRespostas = secoes.reduce((total, secao) => total + secao.itens.length, 0);
            return (
              <li key={link.id} className="link-anamnese-item">
                <span>
                  <strong>{ROTULO_STATUS_LINK[situacao]}</strong>
                  <span className="composicao-nota">
                    {" "}· gerado em {formatarData(link.created_at)} · válido até{" "}
                    {formatarData(link.expires_at)}
                    {link.used_at ? ` · respondido em ${formatarData(link.used_at)}` : ""}
                    {situacao === "respondido" ? ` · ${totalRespostas} resposta(s)` : ""}
                  </span>
                </span>
                <span className="card-acoes-botoes">
                  {situacao === "aguardando" && (
                    <button
                      type="button"
                      className="botao-secundario botao-secundario-perigo"
                      onClick={() => void revogar(link)}
                      disabled={ocupado}
                    >
                      <X size={15} aria-hidden /> Revogar
                    </button>
                  )}
                  {situacao === "respondido" && (
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => setRevisando(revisando === link.id ? null : link.id)}
                    >
                      {revisando === link.id ? "Fechar revisão" : "Revisar respostas"}
                    </button>
                  )}
                </span>
                {situacao === "respondido" && revisando === link.id && (
                  <div className="link-anamnese-revisao">
                    {secoes.map((secao) => (
                      <div key={secao.titulo}>
                        <h4 className="anamnese-secao-titulo">{secao.titulo}</h4>
                        <dl className="ficha-resumo">
                          {secao.itens.map((item) => (
                            <div key={item.rotulo}>
                              <dt>{item.rotulo}</dt>
                              <dd>{item.texto}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                    <p className="form-dica">
                      Aplicar mescla estas respostas na anamnese completa sem apagar
                      o que já estava registrado e não foi respondido no link.
                    </p>
                    <span className="card-acoes-botoes">
                      <button
                        type="button"
                        className="botao-primario"
                        onClick={() => void aplicar(link)}
                        disabled={ocupado}
                      >
                        <Check size={16} aria-hidden /> Aplicar à anamnese
                      </button>
                      <button
                        type="button"
                        className="botao-secundario botao-secundario-perigo"
                        onClick={() => setDescartando(link)}
                        disabled={ocupado}
                      >
                        <Trash2 size={15} aria-hidden /> Descartar
                      </button>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {descartando && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="descartar-anamnese-titulo">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2 id="descartar-anamnese-titulo">Descartar respostas?</h2>
            <p>
              As respostas recebidas neste link serão descartadas e nada entra na
              anamnese. Essa ação não tem desfazer.
            </p>
            <div className="modal-rodape">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setDescartando(null)}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="botao-perigo"
                onClick={() => void confirmarDescarte()}
                disabled={ocupado}
              >
                {ocupado ? "Descartando..." : "Descartar respostas"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
