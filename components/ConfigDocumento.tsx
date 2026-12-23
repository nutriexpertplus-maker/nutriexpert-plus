"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import type { ConfigDocumento } from "@/lib/relatorio-modelo";
import { buscarConfigDocumento, salvarConfigDocumento } from "@/lib/fase-b-dados";

/**
 * Cabeçalho e assinatura do relatório em PDF, editáveis pela
 * proprietária e guardados por usuária na própria conta Supabase.
 */
export default function ConfigDocumentoForm({
  config,
  aoSalvar,
}: {
  config: ConfigDocumento;
  aoSalvar: (config: ConfigDocumento) => void;
}) {
  const [rascunho, setRascunho] = useState<ConfigDocumento>(config);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => setRascunho(config), [config]);

  function campo(chave: keyof ConfigDocumento, rotulo: string, dica: string) {
    return (
      <label className="filtro">
        <span>{rotulo}</span>
        <input
          value={rascunho[chave]}
          placeholder={dica}
          onChange={(e) => setRascunho({ ...rascunho, [chave]: e.target.value })}
        />
      </label>
    );
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    setAviso(null);
    try {
      const salva = await salvarConfigDocumento(rascunho);
      aoSalvar(salva);
      setAviso("Cabeçalho e assinatura salvos na sua conta.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="config-documento">
      <div className="config-documento-grade">
        {campo("cabecalho_nome", "Nome no cabeçalho", "NutriExpert — Nutrição Funcional")}
        {campo("cabecalho_subtitulo", "Frase do cabeçalho", "Seus exames, com o seu olhar funcional")}
        {campo("cabecalho_contato", "Contato no cabeçalho", "Telefone, e-mail ou endereço (opcional)")}
        {campo("profissional_nome", "Seu nome (assinatura)", "Nome que assina o relatório")}
        {campo("registro_profissional", "Registro profissional", "Ex.: CRN, se quiser mostrar")}
        {campo("assinatura_texto", "Texto da assinatura", "Ex.: Nutricionista — Saúde Integrativa")}
      </div>
      {erro && (
        <div className="aviso aviso-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}
      {aviso && (
        <div className="aviso" role="status">
          <p>{aviso}</p>
        </div>
      )}
      <button
        type="button"
        className="botao-secundario"
        disabled={salvando}
        onClick={() => void salvar()}
      >
        <Save size={16} aria-hidden /> {salvando ? "Salvando..." : "Salvar cabeçalho e assinatura"}
      </button>
    </div>
  );
}

/** Tela de Configurações: por enquanto, o documento do relatório. */
export function ConfiguracoesDocumento() {
  const [config, setConfig] = useState<ConfigDocumento | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarConfigDocumento()
      .then((c) => ativo && setConfig(c))
      .catch((e) => ativo && setErro(e instanceof Error ? e.message : "Erro ao carregar."));
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <>
      <h1>Configurações</h1>
      <p className="descricao">
        Cabeçalho e assinatura que saem no relatório em PDF. Ficam guardados na sua conta,
        e cada pessoa que loga tem os seus.
      </p>
      <section className="ficha-secao" aria-labelledby="config-documento-titulo">
        <h3 id="config-documento-titulo">Documento do relatório</h3>
        {erro ? (
          <div className="aviso aviso-erro" role="alert">
            <p>{erro}</p>
          </div>
        ) : config ? (
          <ConfigDocumentoForm config={config} aoSalvar={setConfig} />
        ) : (
          <p className="descricao">Carregando...</p>
        )}
      </section>
      <p className="form-dica">
        Outras configurações (perfil, senha, preferências) entram em etapas seguintes, sem
        fingir que já existem.
      </p>
    </>
  );
}
