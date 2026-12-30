"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileDown, Pencil, Save, Trash2 } from "lucide-react";
import BarraLeitura from "@/components/BarraLeitura";
import RelatorioModelo from "@/components/RelatorioModelo";
import LinhaCiclo from "@/components/LinhaCiclo";
import {
  contextoCicloDaAnalise,
  contextoHormonioNaAnalise,
  ehHormonioFeminino,
  saudeMulherAnamnese,
} from "@/lib/ciclo";
import {
  formatarData,
  formatarNumero,
  lerResultado,
  resumoAnamnese,
  rotuloServico,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import {
  atualizarAnalise,
  atualizarResultadoAnalise,
  excluirResultadoAnalise,
  salvarEdicaoResultado,
  buscarAnalise,
  buscarConfigDocumento,
  buscarPaciente,
  listarAnalises,
  listarResultados,
  listarResultadosDeAnalises,
} from "@/lib/fase-b-dados";
import {
  CONFIG_DOCUMENTO_PADRAO,
  type ConfigDocumento,
} from "@/lib/relatorio-modelo";
import { buscarMarcador } from "@/lib/marcadores";
import { calcularRazoes } from "@/lib/quartis";
import { buscarAtivo, rotuloVia } from "@/lib/ativos";
import {
  CLASSIFICACOES_RESULTADO,
  GUIA_RELATORIO,
  classificacaoAutomatica,
  validarEdicaoResultado,
} from "@/lib/relatorio-simples";

const ABAS_RELATORIO = [
  { id: "relatorio", rotulo: "Relatório" },
  { id: "marcadores", rotulo: "Marcadores" },
  { id: "resumo", rotulo: "Resumo" },
  { id: "plano", rotulo: "Plano Alimentar" },
  { id: "suplementacao", rotulo: "Suplementação" },
  { id: "injetaveis", rotulo: "Injetáveis" },
  { id: "peptideos", rotulo: "Peptídeos" },
  { id: "detalhes", rotulo: "Detalhes técnicos" },
] as const;

/**
 * Relatório da análise: resumo cruzando resultados com a anamnese,
 * marcador a marcador por grupo com barrinha e faixas honestas,
 * sugestões clicáveis para avaliação clínica, texto editável e o
 * relatório modelo da Fase 3 (seções editáveis, tabela travada,
 * PDF pela impressão e compartilhamento sem envio automático).
 */
export default function RelatorioAnalise({ analiseId }: { analiseId: string }) {
  const [analise, setAnalise] = useState<Analise | null | undefined>(undefined);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [resultados, setResultados] = useState<ResultadoAnalise[]>([]);
  const [analisesPaciente, setAnalisesPaciente] = useState<Analise[]>([]);
  const [resultadosPaciente, setResultadosPaciente] = useState<ResultadoAnalise[]>([]);
  const [configDocumento, setConfigDocumento] =
    useState<ConfigDocumento>(CONFIG_DOCUMENTO_PADRAO);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [aba, setAba] = useState<string>("relatorio");
  const [edicoes, setEdicoes] = useState<Record<string, { valor: string; unidade: string; referencia: string; classificacao: string }>>({});
  const [salvandoMarcador, setSalvandoMarcador] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("editar") === "1") setAba("marcadores");
    if (params.get("pdf") === "1") setAviso("Toque em Baixar PDF aqui em cima para salvar o relatório.");
    let ativo = true;
    (async () => {
      try {
        const encontrada = await buscarAnalise(analiseId);
        if (!ativo) return;
        setAnalise(encontrada);
        if (!encontrada) return;
        setTexto(encontrada.relatorio_texto ?? "");
        const [p, lista, analises, config] = await Promise.all([
          buscarPaciente(encontrada.paciente_id),
          listarResultados(encontrada.id),
          listarAnalises(encontrada.paciente_id),
          buscarConfigDocumento().catch(() => CONFIG_DOCUMENTO_PADRAO),
        ]);
        if (!ativo) return;
        setPaciente(p);
        setResultados(lista);
        setAnalisesPaciente(analises);
        setConfigDocumento(config);
        const todos = await listarResultadosDeAnalises(analises.map((a) => a.id));
        if (!ativo) return;
        setResultadosPaciente(todos);
      } catch (e) {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar a análise.");
        setAnalise(null);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [analiseId]);

  const contextoCiclo = paciente
    ? contextoCicloDaAnalise(paciente.anamnese?.ciclos_analises, analise?.id ?? "")
    : null;

  const itens = useMemo(
    () =>
      resultados
        .map((resultado) => {
          const marcador = buscarMarcador(resultado.marcador_id);
          return marcador
            ? { marcador, resultado, leitura: lerResultado(marcador, resultado, contextoCiclo, paciente?.sexo) }
            : null;
        })
        .filter((item) => item !== null)
        .sort((a, b) =>
          a.marcador.grupo === b.marcador.grupo
            ? a.marcador.nome.localeCompare(b.marcador.nome, "pt-BR")
            : a.marcador.grupo.localeCompare(b.marcador.grupo, "pt-BR"),
        ),
    [resultados, contextoCiclo, paciente?.sexo],
  );

  const grupos = useMemo(() => {
    const mapa = new Map<string, typeof itens>();
    for (const item of itens) {
      const lista = mapa.get(item.marcador.grupo) ?? [];
      lista.push(item);
      mapa.set(item.marcador.grupo, lista);
    }
    return [...mapa.entries()];
  }, [itens]);

  const contagens = useMemo(
    () => ({
      dentro: itens.filter((i) => i.leitura.situacao === "dentro_funcional").length,
      foraFuncional: itens.filter((i) => i.leitura.situacao === "fora_funcional").length,
      foraLab: itens.filter((i) => i.leitura.situacao === "fora_laboratorial").length,
      pendentes: itens.filter((i) => i.leitura.situacao === "faixa_pendente").length,
      qualitativos: itens.filter((i) => i.leitura.situacao === "qualitativo").length,
    }),
    [itens],
  );

  const atencao = itens.filter((item) =>
    ["fora_laboratorial", "fora_funcional", "faixa_pendente"].includes(item.leitura.situacao),
  );
  const anamnese = paciente ? resumoAnamnese(paciente.anamnese) : [];
  const saudeMulher = paciente ? saudeMulherAnamnese(paciente.anamnese?.completa) : [];
  const queixas = anamnese.find((linha) => linha.rotulo === "Queixas principais");

  if (analise === undefined) return <p className="descricao">Carregando relatório...</p>;

  if (!analise) {
    return (
      <>
        <Link className="voltar" href="/dashboard">
          <ArrowLeft size={17} aria-hidden /> Voltar para o Dashboard
        </Link>
        <section className="painel">
          <h1>Análise não encontrada</h1>
          <p>
            {erro
              ? `Não foi possível carregar: ${erro}`
              : "Esta análise não existe nos seus registros ou foi excluída."}
          </p>
        </section>
      </>
    );
  }

  async function salvar(status?: string) {
    if (!analise) return;
    setSalvando(true);
    setErro(null);
    setAviso(null);
    try {
      const atualizada = await atualizarAnalise(analise.id, {
        relatorio_texto: texto,
        ...(status ? { status } : {}),
      });
      setAnalise(atualizada);
      setAviso(
        status === "concluido"
          ? "Relatório salvo e marcado como concluído."
          : "Relatório salvo como rascunho.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o relatório.");
    } finally {
      setSalvando(false);
    }
  }

  function edicaoDoItem(item: (typeof itens)[number]) {
    const salva = paciente?.anamnese?.edicoes_resultados?.[item.resultado.id];
    return (
      edicoes[item.resultado.id] ?? {
        valor:
          item.resultado.valor !== null
            ? String(item.resultado.valor).replace(".", ",")
            : (item.resultado.valor_texto ?? ""),
        unidade: item.resultado.unidade ?? item.marcador.unidade_padrao,
        referencia:
          salva?.referencia_texto ??
          item.marcador.faixa_governante?.texto_original ??
          "A confirmar no laudo",
        classificacao:
          salva?.classificacao ??
          classificacaoAutomatica({
            situacao: item.leitura.situacao,
            valor: item.resultado.valor,
            valorTexto: item.resultado.valor_texto,
          }),
      }
    );
  }

  async function salvarMarcador(item: (typeof itens)[number]) {
    if (!paciente) return;
    const edicao = edicaoDoItem(item);
    const validacao = validarEdicaoResultado({
      valorTextoDigitado: edicao.valor,
      unidade: edicao.unidade,
      referenciaTexto: edicao.referencia,
      classificacao: edicao.classificacao,
    });
    if (validacao.erro) {
      setErro(validacao.erro);
      return;
    }
    setSalvandoMarcador(item.resultado.id);
    setErro(null);
    try {
      const atualizado = await atualizarResultadoAnalise(item.resultado.id, {
        valor: validacao.valor,
        valor_texto: validacao.valorTexto,
        unidade: edicao.unidade.trim() || null,
      });
      const pacienteAtualizado = await salvarEdicaoResultado(paciente.id, item.resultado.id, {
        referencia_texto: edicao.referencia.trim(),
        classificacao: edicao.classificacao,
      });
      setResultados((atual) =>
        atual.map((r) => (r.id === atualizado.id ? atualizado : r)),
      );
      setResultadosPaciente((atual) =>
        atual.map((r) => (r.id === atualizado.id ? atualizado : r)),
      );
      setPaciente(pacienteAtualizado);
      setAviso(`${item.marcador.nome} salvo. O relatório já usa o valor novo.`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o marcador.");
    } finally {
      setSalvandoMarcador(null);
    }
  }

  async function excluirMarcador(item: (typeof itens)[number]) {
    setSalvandoMarcador(item.resultado.id);
    try {
      await excluirResultadoAnalise(item.resultado.id);
      setResultados((atual) => atual.filter((r) => r.id !== item.resultado.id));
      setResultadosPaciente((atual) => atual.filter((r) => r.id !== item.resultado.id));
      setAviso(`${item.marcador.nome} removido do relatório.`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível remover o marcador.");
    } finally {
      setSalvandoMarcador(null);
    }
  }

  return (
    <>
      <Link
        className="voltar nao-imprimir"
        href={paciente ? `/pacientes/${paciente.id}` : "/dashboard"}
      >
        <ArrowLeft size={17} aria-hidden />{" "}
        {paciente ? `Voltar para ${paciente.nome}` : "Voltar para o Dashboard"}
      </Link>

      <div className="meus-cabecalho nao-imprimir">
        <div>
          <h1>Relatório de análise{paciente ? ` — ${paciente.nome}` : ""}</h1>
          <p className="descricao">
            Coleta em {formatarData(analise.data_coleta ?? analise.created_at)}
            {analise.laboratorio ? ` · ${analise.laboratorio}` : ""} ·{" "}
            {analise.servicos.map(rotuloServico).join("; ") || "Sem serviço marcado"} ·{" "}
            {analise.status === "concluido" ? "Concluída" : "Rascunho"}
          </p>
        </div>
        <span className="selo">
          {analise.status === "concluido" ? "Concluída" : "Rascunho editável"}
        </span>
      </div>

      <div className="aviso guia-relatorio nao-imprimir" role="note">
        <p>
          <strong>Onde fica:</strong> {GUIA_RELATORIO.join(" → ")}. Este relatório fica
          salvo na ficha da paciente — sair da tela não apaga nada.
        </p>
        <span className="card-acoes-botoes">
          <button type="button" className="botao-primario" onClick={() => setAba("marcadores")}>
            <Pencil size={16} aria-hidden /> Editar relatório
          </button>
          <button type="button" className="botao-secundario" onClick={() => { setAba("relatorio"); window.setTimeout(() => window.print(), 150); }}>
            <FileDown size={16} aria-hidden /> Baixar PDF
          </button>
        </span>
      </div>

      <div className="abas paciente-abas nao-imprimir" role="tablist" aria-label="Relatório e edição">
        {ABAS_RELATORIO.filter(
          (item) =>
            analise.servicos.length === 0 ||
            (item.id !== "plano" && item.id !== "suplementacao" && item.id !== "injetaveis" && item.id !== "peptideos") ||
            (item.id === "plano" && analise.servicos.includes("plano")) ||
            (item.id === "suplementacao" && analise.servicos.includes("plano")) ||
            (item.id === "injetaveis" && analise.servicos.includes("injetavel")) ||
            (item.id === "peptideos" && analise.servicos.includes("peptideos")),
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            className={`aba ${aba === item.id ? "ativa" : ""}`}
            onClick={() => setAba(item.id)}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro nao-imprimir" role="alert">
          <p>{erro}</p>
        </div>
      )}
      {aviso && (
        <div className="aviso nao-imprimir" role="status">
          <p>{aviso}</p>
        </div>
      )}

      {aba === "detalhes" && (<section className="ficha-secao nao-imprimir" aria-labelledby="resumo-analise-titulo">
        <h3 id="resumo-analise-titulo">Resumo — exame × história clínica</h3>
        <p>
          {itens.length} marcador(es) lançado(s): {contagens.dentro} dentro da faixa
          funcional definida, {contagens.foraFuncional} dentro do laboratório mas fora da
          faixa funcional, {contagens.foraLab} fora da faixa laboratorial,{" "}
          {contagens.pendentes} com faixa funcional pendente e {contagens.qualitativos}{" "}
          qualitativo(s).
        </p>
        {queixas && atencao.length > 0 && (
          <p>
            Cruzando com as queixas (<strong>{queixas.texto}</strong>), vale olhar com
            atenção: {atencao.map((item) => item.marcador.nome).join(", ")}. A correlação
            clínica é sua; o sistema só organiza os dados.
          </p>
        )}
        {anamnese.length > 0 ? (
          <dl className="ficha-resumo">
            {anamnese.map((linha) => (
              <div key={linha.rotulo}>
                <dt>{linha.rotulo}</dt>
                <dd>{linha.texto}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>
            Anamnese ainda não registrada para esta pessoa — preencha na ficha do paciente
            para o cruzamento com a história clínica aparecer aqui.
          </p>
        )}
      </section>)}

      {aba === "detalhes" && itens.length > 0 && (
        <section className="ficha-secao nao-imprimir" aria-labelledby="fontes-relatorio-titulo">
          <h3 id="fontes-relatorio-titulo">Fontes das faixas (só na tela, fora do PDF)</h3>
          <ul className="ficha-lista">
            {itens.map(({ marcador }) => (
              <li key={marcador.id}>
                <strong>{marcador.nome}:</strong>{" "}
                {marcador.faixa_governante
                  ? `${marcador.faixa_governante.texto_original} — ${marcador.faixa_governante.rotulo}; fonte: ${marcador.faixa_governante.fonte}.`
                  : `sem faixa integrativa cadastrada; referência impressa ${marcador.referencia_relatorio.texto}, a confirmar contra o laudo.`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {aba === "detalhes" && (contextoCiclo ||
        saudeMulher.length > 0 ||
        itens.some((item) => ehHormonioFeminino(item.marcador.id))) && (
        <section className="ficha-secao nao-imprimir" aria-labelledby="ciclo-relatorio-titulo">
          <h3 id="ciclo-relatorio-titulo">Ciclo menstrual e saúde da mulher</h3>
          {contextoCiclo ? (
            <LinhaCiclo contexto={contextoCiclo} />
          ) : (
            <p>
              Esta análise não tem DUM/menopausa registrados (foi criada antes desta
              exigência). Os hormônios femininos abaixo são lidos sem fase do ciclo.
            </p>
          )}
          {saudeMulher.length > 0 && (
            <dl className="ficha-resumo">
              {saudeMulher.map((linha) => (
                <div key={linha.rotulo}>
                  <dt>{linha.rotulo}</dt>
                  <dd>{linha.texto}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="form-dica">
            Fases de referência do ciclo médio de 28 dias: menstrual 1–5, folicular 6–13,
            ovulatória ≈14, lútea 15–28. Faixa funcional por fase ainda não foi definida —
            a referência mostrada em cada hormônio é a do relatório/laudo, a confirmar.
          </p>
        </section>
      )}

      {aba === "detalhes" && grupos.map(([grupo, itensDoGrupo]) => (
        <section className="ficha-secao nao-imprimir" key={grupo} aria-label={`Marcadores de ${grupo}`}>
          <h3>{grupo}</h3>
          {itensDoGrupo.map(({ marcador, resultado, leitura }) => {
            const ativos = marcador.ativos_relacionados
              .map((ativoId) => buscarAtivo(ativoId))
              .filter((ativo) => ativo !== undefined);
            return (
              <article className="resultado-relatorio" key={resultado.id}>
                <div className="meus-cabecalho">
                  <div>
                    <strong>
                      <Link className="link-acao" href={`/bibliotecas/marcadores/${marcador.id}`}>
                        {marcador.nome}
                      </Link>
                      :{" "}
                      {resultado.valor !== null
                        ? `${formatarNumero(resultado.valor)} ${resultado.unidade ?? marcador.unidade_padrao}`
                        : (resultado.valor_texto ?? "—")}
                    </strong>
                    <p className="card-texto">{leitura.titulo}</p>
                  </div>
                  {marcador.faixa_governante ? (
                    <span className="selo">
                      {marcador.faixa_governante.estado === "decidida"
                        ? `Funcional definida por você ${marcador.faixa_governante.texto_original}`
                        : `Integrativa provisória ${marcador.faixa_governante.texto_original}`}
                    </span>
                  ) : (
                    <span className="selo selo-incompleta">Faixa funcional pendente</span>
                  )}
                </div>
                <p>{leitura.texto}</p>
                {contextoHormonioNaAnalise(marcador.id, contextoCiclo) && (
                  <p className="ciclo-contexto-hormonio">
                    <strong>Contexto do ciclo:</strong>{" "}
                    {contextoHormonioNaAnalise(marcador.id, contextoCiclo)}
                  </p>
                )}
                {leitura.rotuloQuartil && (
                  <p className="teste-valor-quartil">
                    {leitura.quartil !== null ? `Quartil ${leitura.quartil} de 4. ` : ""}
                    {leitura.rotuloQuartil}
                  </p>
                )}
                {resultado.valor !== null && marcador.tipo_resultado === "quantitativo" && (
                  <BarraLeitura marcador={marcador} valor={resultado.valor} contextoCiclo={contextoCiclo} />
                )}
                {(ativos.length > 0 || marcador.categorias_protocolos_relacionadas.length > 0) && (
                  <p className="card-texto">
                    <strong>Sugestões para a sua avaliação</strong> (não é prescrição
                    automática, sem dose):{" "}
                    {ativos.map((ativo) => (
                      <Link
                        key={ativo.id}
                        className="apresentacao-link"
                        href={`/bibliotecas/ativos/${ativo.id}`}
                      >
                        {ativo.nome} — {rotuloVia(ativo.via).toLowerCase()}
                      </Link>
                    ))}
                    {marcador.categorias_protocolos_relacionadas.map((categoria) => (
                      <Link
                        key={categoria}
                        className="apresentacao-link"
                        href={`/bibliotecas/protocolos?tema=${encodeURIComponent(categoria)}`}
                      >
                        Protocolos: {categoria}
                      </Link>
                    ))}
                  </p>
                )}
              </article>
            );
          })}
        </section>
      ))}

      {aba === "detalhes" && (() => {
        const razoes = calcularRazoes(
          resultados,
          (id) => buscarMarcador(id)?.unidade_padrao ?? "",
        );
        return razoes.length > 0 ? (
          <section className="ficha-secao nao-imprimir" aria-labelledby="razoes-relatorio-titulo">
            <h3 id="razoes-relatorio-titulo">Razões calculadas da mesma coleta</h3>
            <ul className="ficha-lista">
              {razoes.map((razao) => (
                <li key={razao.definicao.id}>{razao.texto}</li>
              ))}
            </ul>
          </section>
        ) : null;
      })()}

      {aba === "resumo" && (<section className="ficha-secao nao-imprimir" aria-labelledby="texto-relatorio-titulo">
        <h3 id="texto-relatorio-titulo">Texto complementar da análise (editável por você)</h3>
        <p className="form-dica">
          O texto nasce organizado a partir dos resultados e da anamnese. Edite com a sua
          interpretação clínica e salve — ele fica no seu Supabase, junto da análise.
        </p>
        <label className="filtro">
          <span>Relatório</span>
          <textarea
            rows={16}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Texto do relatório"
          />
        </label>
        <div className="painel-rodape">
          <span>
            Este texto complementar continua salvo junto da análise. O documento para
            baixar/compartilhar é o relatório modelo logo abaixo.
          </span>
          <span className="card-acoes-botoes">
            <button
              type="button"
              className="botao-secundario"
              disabled={salvando}
              onClick={() => void salvar()}
            >
              <Save size={16} aria-hidden /> {salvando ? "Salvando..." : "Salvar rascunho"}
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={salvando}
              onClick={() => void salvar("concluido")}
            >
              <CheckCircle2 size={16} aria-hidden /> Salvar e concluir
            </button>
          </span>
        </div>
      </section>)}

      {aba === "marcadores" && (
        <section className="ficha-secao nao-imprimir" aria-labelledby="editar-marcadores-titulo">
          <h3 id="editar-marcadores-titulo">Marcadores do relatório</h3>
          <p className="descricao">
            Corrija valor, unidade, referência e classificação. Toque em Salvar em cada
            linha alterada — o relatório e a tabela evolutiva passam a usar o valor novo.
          </p>
          <div className="paciente-tabela-wrap">
            <table className="paciente-tabela relatorio-editar-tabela">
              <thead>
                <tr><th>Indicador</th><th>Valor</th><th>Unidade</th><th>Referência</th><th>Classificação</th><th>Ações</th></tr>
              </thead>
              <tbody>
                {itens.map((item) => {
                  const edicao = edicaoDoItem(item);
                  const mudar = (campo: string, valor: string) =>
                    setEdicoes((atual) => ({
                      ...atual,
                      [item.resultado.id]: { ...edicao, [campo]: valor },
                    }));
                  return (
                    <tr key={item.resultado.id}>
                      <td><strong>{item.marcador.nome}</strong></td>
                      <td><input aria-label={`Valor de ${item.marcador.nome}`} value={edicao.valor} onChange={(e) => mudar("valor", e.target.value)} /></td>
                      <td><input aria-label={`Unidade de ${item.marcador.nome}`} value={edicao.unidade} onChange={(e) => mudar("unidade", e.target.value)} /></td>
                      <td><input aria-label={`Referência de ${item.marcador.nome}`} value={edicao.referencia} onChange={(e) => mudar("referencia", e.target.value)} /></td>
                      <td>
                        <select aria-label={`Classificação de ${item.marcador.nome}`} value={edicao.classificacao} onChange={(e) => mudar("classificacao", e.target.value)}>
                          {CLASSIFICACOES_RESULTADO.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className="card-acoes-botoes">
                          <button type="button" className="botao-primario" disabled={salvandoMarcador === item.resultado.id} onClick={() => void salvarMarcador(item)}>
                            <Save size={15} aria-hidden /> Salvar
                          </button>
                          <button type="button" className="botao-icone botao-icone-perigo" aria-label={`Remover ${item.marcador.nome}`} disabled={salvandoMarcador === item.resultado.id} onClick={() => void excluirMarcador(item)}>
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {itens.length === 0 && <p>Nenhum marcador lançado nesta análise ainda.</p>}
        </section>
      )}

      {paciente && (
        <RelatorioModelo
          paciente={paciente}
          analise={analise}
          analises={analisesPaciente.length ? analisesPaciente : [analise]}
          resultados={resultadosPaciente.length ? resultadosPaciente : resultados}
          config={configDocumento}
          aoSalvarConfig={setConfigDocumento}
          aoSalvarPaciente={setPaciente}
          abaEdicao={aba}
        />
      )}
    </>
  );
}
