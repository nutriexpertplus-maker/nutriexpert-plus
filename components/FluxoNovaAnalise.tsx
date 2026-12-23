"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FlaskConical,
  Pill,
  Plus,
  Salad,
  Sparkles,
  Syringe,
  Trash2,
} from "lucide-react";
import BarraLeitura from "@/components/BarraLeitura";
import LinhaCiclo from "@/components/LinhaCiclo";
import UploadLaudo from "@/components/UploadLaudo";
import type {
  ItemAuditoriaLaudo,
  MencaoDescartadaLaudo,
} from "@/lib/laudo-pdf";
import {
  calcularCiclo,
  ehSexoFeminino,
  ehSexoMasculino,
  montarContextoCiclo,
  validarContextoCiclo,
  type SituacaoCiclo,
} from "@/lib/ciclo";
import FormularioPaciente from "@/components/FormularioPaciente";
import {
  SERVICOS_ANALISE,
  analisarNumero,
  avisoValorAbsurdo,
  formatarNumero,
  gerarTextoRelatorio,
  lerResultado,
  resumoAnamnese,
  secoesAnamnesePreenchidas,
  rotuloServico,
  type Paciente,
  type ResultadoLancado,
} from "@/lib/fase-b";
import { criarAnaliseComResultados, listarPacientes } from "@/lib/fase-b-dados";
import { MARCADORES, buscarMarcador, type Marcador } from "@/lib/marcadores";
import { calcularRazoes } from "@/lib/quartis";
import { normalizar } from "@/lib/texto";

const ICONES_SERVICO: Record<string, typeof FlaskConical> = {
  exame: FlaskConical,
  plano: Salad,
  injetavel: Syringe,
  peptideos: Sparkles,
};

type Etapa = 1 | 2 | 3 | 4;

/**
 * Nova Análise em 3 passos (Serviços, Paciente, Exame) + conferência
 * item a item antes de gerar. O lançamento é manual: buscar o
 * marcador nos 92, lançar só o valor, ver a barrinha na hora.
 * Nada é analisado nem salvo sem a conferência confirmada.
 */
export default function FluxoNovaAnalise({
  servicosIniciais,
  pacienteInicialId,
}: {
  servicosIniciais: string[];
  pacienteInicialId?: string;
}) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>(pacienteInicialId ? 2 : 1);
  const [servicos, setServicos] = useState<string[]>(
    servicosIniciais.filter((id) => SERVICOS_ANALISE.some((s) => s.id === id)),
  );
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null);
  const [pacienteId, setPacienteId] = useState(pacienteInicialId ?? "");
  const [buscaPaciente, setBuscaPaciente] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [dataColeta, setDataColeta] = useState("");
  const [situacaoCiclo, setSituacaoCiclo] = useState<SituacaoCiclo | "">("");
  const [dum, setDum] = useState("");
  const [laboratorio, setLaboratorio] = useState("");
  const [buscaMarcador, setBuscaMarcador] = useState("");
  const [marcadorEscolhido, setMarcadorEscolhido] = useState<Marcador | null>(null);
  const [valorTexto, setValorTexto] = useState("");
  const [resultados, setResultados] = useState<ResultadoLancado[]>([]);
  const [auditoriaItens, setAuditoriaItens] = useState<ItemAuditoriaLaudo[]>([]);
  const [laudoMeta, setLaudoMeta] = useState<{
    arquivo_nome: string;
    arquivo_tamanho_bytes: number;
    origem: "pdf_texto" | "pdf_escaneado" | "foto";
    paginas: number;
    confianca_media: number | null;
    data_coleta_extraida: string | null;
    laboratorio_extraido: string | null;
    nao_reconhecidos: string[];
    descartados: MencaoDescartadaLaudo[];
  } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarPacientes()
      .then((lista) => {
        if (ativo) setPacientes(lista);
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar os pacientes.");
        setPacientes([]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const paciente = useMemo(
    () => (pacientes ?? []).find((p) => p.id === pacienteId) ?? null,
    [pacientes, pacienteId],
  );

  const pacientesFiltrados = useMemo(() => {
    const termo = normalizar(buscaPaciente);
    if (!termo) return pacientes ?? [];
    return (pacientes ?? []).filter((p) => normalizar(p.nome).includes(termo));
  }, [pacientes, buscaPaciente]);

  const sugestoesMarcador = useMemo(() => {
    const termo = normalizar(buscaMarcador);
    if (termo.length < 2 || marcadorEscolhido) return [];
    return MARCADORES.filter((marcador) =>
      normalizar(`${marcador.nome} ${marcador.sinonimos.join(" ")} ${marcador.grupo}`).includes(
        termo,
      ),
    ).slice(0, 8);
  }, [buscaMarcador, marcadorEscolhido]);

  const valorNumero = useMemo(
    () =>
      marcadorEscolhido?.tipo_resultado === "quantitativo"
        ? analisarNumero(valorTexto)
        : null,
    [marcadorEscolhido, valorTexto],
  );
  const avisoAbsurdo =
    marcadorEscolhido && valorNumero !== null
      ? avisoValorAbsurdo(marcadorEscolhido, valorNumero)
      : null;

  function selecionarPaciente(p: Paciente) {
    setPacienteId(p.id);
    setDum("");
    // Se a anamnese completa já diz menopausa, a caixinha nasce
    // marcada — ela pode trocar antes de concluir.
    const situacaoAnamnese = p.anamnese?.completa?.respostas?.situacao_ciclo;
    setSituacaoCiclo(situacaoAnamnese === "Menopausa" ? "menopausa" : "");
  }

  function alternarServico(id: string) {
    setServicos((atual) =>
      atual.includes(id) ? atual.filter((s) => s !== id) : [...atual, id],
    );
  }

  function escolherMarcador(marcador: Marcador) {
    setMarcadorEscolhido(marcador);
    setBuscaMarcador(marcador.nome);
    setValorTexto("");
    setErro(null);
  }

  function adicionarResultado() {
    if (!marcadorEscolhido) return;
    if (resultados.some((r) => r.marcador_id === marcadorEscolhido.id)) {
      setErro(
        `${marcadorEscolhido.nome} já foi lançado nesta análise. Remova o lançamento anterior na lista para trocar o valor.`,
      );
      return;
    }
    if (marcadorEscolhido.tipo_resultado === "quantitativo") {
      if (valorNumero === null) {
        setErro("Digite o valor do resultado, usando vírgula para decimal (ex.: 4,5).");
        return;
      }
      setResultados((atual) => [
        ...atual,
        {
          marcador_id: marcadorEscolhido.id,
          valor: valorNumero,
          valor_texto: null,
          unidade: marcadorEscolhido.unidade_padrao,
        },
      ]);
    } else {
      if (!valorTexto.trim()) {
        setErro("Digite o resultado qualitativo como está no laudo (ex.: Negativo).");
        return;
      }
      setResultados((atual) => [
        ...atual,
        {
          marcador_id: marcadorEscolhido.id,
          valor: null,
          valor_texto: valorTexto.trim(),
          unidade: marcadorEscolhido.unidade_padrao,
        },
      ]);
    }
    setMarcadorEscolhido(null);
    setBuscaMarcador("");
    setValorTexto("");
    setErro(null);
  }

  const exigeCiclo = Boolean(paciente) && !ehSexoMasculino(paciente?.sexo);
  const erroCiclo = paciente
    ? validarContextoCiclo({
        sexo: paciente.sexo,
        situacao: situacaoCiclo,
        dum,
        dataColeta,
      })
    : null;
  const calculoCiclo =
    situacaoCiclo === "dum" && dum && dataColeta ? calcularCiclo(dum, dataColeta) : null;
  const contextoCicloPrevia =
    exigeCiclo && situacaoCiclo && !erroCiclo
      ? montarContextoCiclo({
          analiseId: "previsao",
          situacao: situacaoCiclo,
          dum,
          dataColeta,
        })
      : null;

  async function gerarRelatorio() {
    if (!paciente) return;
    if (erroCiclo) {
      setErro(erroCiclo);
      setEtapa(3);
      return;
    }
    setGerando(true);
    setErro(null);
    try {
      const itens = resultados
        .map((resultado) => {
          const marcador = buscarMarcador(resultado.marcador_id);
          return marcador
            ? { marcador, resultado, leitura: lerResultado(marcador, resultado, contextoCicloPrevia) }
            : null;
        })
        .filter((item) => item !== null);
      const texto = gerarTextoRelatorio({
        paciente,
        servicos,
        dataColeta: dataColeta || null,
        laboratorio: laboratorio.trim() || null,
        itens,
        contextoCiclo: contextoCicloPrevia,
      });
      const analise = await criarAnaliseComResultados({
        pacienteId: paciente.id,
        dataColeta: dataColeta || null,
        laboratorio: laboratorio.trim() || null,
        servicos,
        relatorioTexto: texto,
        resultados,
        contextoCiclo:
          exigeCiclo && situacaoCiclo ? { situacao: situacaoCiclo, dum } : null,
        auditoriaLaudo:
          laudoMeta && auditoriaItens.length
            ? {
                ...laudoMeta,
                itens: auditoriaItens,
                observacao:
                  laudoMeta.origem === "foto"
                    ? "Foto do laudo lida por OCR neste navegador e conferida item a item; arquivo original não guardado nesta fase."
                    : laudoMeta.origem === "pdf_escaneado"
                      ? "PDF escaneado lido por OCR neste navegador, página a página, e conferido item a item; arquivo original não guardado nesta fase."
                      : "PDF lido no navegador e conferido item a item; arquivo original não guardado nesta fase.",
              }
            : null,
      });
      router.push(`/analises/${analise.id}`);
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível gerar o relatório: ${e.message}`
          : "Não foi possível gerar o relatório. Tente de novo.",
      );
      setGerando(false);
    }
  }

  const anamnesePaciente = paciente ? resumoAnamnese(paciente.anamnese) : [];

  return (
    <section className="painel" aria-labelledby="nova-analise-fluxo-titulo">
      <div className="painel-cabecalho">
        <div>
          <h1 id="nova-analise-fluxo-titulo">Nova Análise / Protocolo</h1>
          <p>
            Serviços, paciente com anamnese e exame lançado marcador a marcador — com
            conferência item a item antes de gerar o relatório.
          </p>
        </div>
        <ol className="passos" aria-label="Etapas">
          {["Serviços", "Paciente", "Exame", "Conferência"].map((rotulo, indice) => (
            <li
              key={rotulo}
              className={`passo${etapa === indice + 1 ? " ativo" : ""}`}
              aria-current={etapa === indice + 1 ? "step" : undefined}
            >
              <span>{indice + 1}</span> {rotulo}
            </li>
          ))}
        </ol>
      </div>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      {etapa === 1 && (
        <>
          <p className="descricao">Selecione o que deseja gerar ou analisar:</p>
          <div className="servicos">
            {SERVICOS_ANALISE.map((servico) => {
              const Icone = ICONES_SERVICO[servico.id] ?? FlaskConical;
              const ativo = servicos.includes(servico.id);
              return (
                <button
                  key={servico.id}
                  type="button"
                  className={`servico${ativo ? " selecionado" : ""}`}
                  aria-pressed={ativo}
                  onClick={() => alternarServico(servico.id)}
                >
                  <Icone size={26} aria-hidden />
                  <strong>{servico.titulo}</strong>
                  <span>{servico.texto}</span>
                  {ativo && (
                    <span className="selo">
                      <Check size={14} aria-hidden /> Selecionado
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="aviso aviso-integrativa" role="note">
            <p>
              <strong>Aviso sobre a análise laboratorial:</strong> a leitura é feita com
              base na Saúde Integrativa, utilizando os quartis como ferramenta de leitura
              posicional — e não só as referências laboratoriais tradicionais. Faixa
              funcional só aparece onde você já definiu com fonte; nos demais marcadores,
              o relatório diz “faixa funcional pendente”, sem inventar ideal.
            </p>
          </div>
          <div className="painel-rodape">
            <span>
              {servicos.length === 0
                ? "Selecione ao menos um serviço para continuar."
                : `${servicos.length} serviço(s) selecionado(s): ${servicos.map(rotuloServico).join("; ")}`}
            </span>
            <button
              type="button"
              className="botao-primario"
              disabled={servicos.length === 0}
              onClick={() => setEtapa(2)}
            >
              Próximo: Paciente <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 2 && (
        <>
          <div className="meus-cabecalho">
            <div>
              <h2>Paciente</h2>
              <p>Escolha quem já está cadastrado ou cadastre agora, com a anamnese resumida.</p>
            </div>
            <button type="button" className="botao-secundario" onClick={() => setCadastrando(true)}>
              <Plus size={16} aria-hidden /> Cadastrar paciente
            </button>
          </div>
          <input
            className="busca"
            type="search"
            placeholder="Buscar paciente pelo nome..."
            aria-label="Buscar paciente"
            value={buscaPaciente}
            onChange={(e) => setBuscaPaciente(e.target.value)}
          />
          {pacientes === null ? (
            <p className="descricao">Carregando pacientes...</p>
          ) : pacientesFiltrados.length === 0 ? (
            <p className="descricao">
              Nenhum paciente cadastrado ainda. Use “Cadastrar paciente” para começar —
              sem paciente de demonstração.
            </p>
          ) : (
            <div className="lista-escolha" role="listbox" aria-label="Pacientes cadastrados">
              {pacientesFiltrados.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={p.id === pacienteId}
                  className={`escolha-paciente${p.id === pacienteId ? " selecionado" : ""}`}
                  onClick={() => selecionarPaciente(p)}
                >
                  <strong>{p.nome}</strong>
                  <span>
                    {resumoAnamnese(p.anamnese).length
                      ? "Anamnese registrada"
                      : "Sem anamnese ainda"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {paciente && (
            <section className="ficha-secao" aria-labelledby="anamnese-resumo-titulo">
              <h3 id="anamnese-resumo-titulo">Anamnese resumida de {paciente.nome}</h3>
              {anamnesePaciente.length === 0 && secoesAnamnesePreenchidas(paciente.anamnese).length === 0 ? (
                <p>
                  Anamnese ainda não registrada. Você pode seguir e preencher depois na
                  ficha do paciente — o relatório cruza o exame com a história clínica
                  quando ela estiver registrada.
                </p>
              ) : (
                <>
                {secoesAnamnesePreenchidas(paciente.anamnese).length > 0 && (
                  <p className="form-dica">
                    Anamnese completa com respostas em:{" "}
                    {secoesAnamnesePreenchidas(paciente.anamnese)
                      .map((secao) => `${secao.titulo} (${secao.respondidas}/${secao.total})`)
                      .join(" · ")}
                  </p>
                )}
                <dl className="ficha-resumo">
                  {anamnesePaciente.map((linha) => (
                    <div key={linha.rotulo}>
                      <dt>{linha.rotulo}</dt>
                      <dd>{linha.texto}</dd>
                    </div>
                  ))}
                </dl>
                </>
              )}
            </section>
          )}

          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(1)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Serviços
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={!paciente}
              onClick={() => setEtapa(3)}
            >
              Próximo: Exame <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 3 && paciente && (
        <>
          <h2>Exame de {paciente.nome}</h2>
          <p className="descricao">
            Lance só o resultado de cada marcador. A barrinha mostra na hora onde o valor
            cai; marcador sem faixa funcional definida aparece como pendente, sem inventar.
          </p>
          <div className="form-grade">
            <label className="filtro">
              <span>Data da coleta</span>
              <input
                type="date"
                value={dataColeta}
                onChange={(e) => setDataColeta(e.target.value)}
              />
            </label>
            <label className="filtro">
              <span>Laboratório</span>
              <input
                type="text"
                value={laboratorio}
                onChange={(e) => setLaboratorio(e.target.value)}
                placeholder="Nome do laboratório do laudo"
              />
            </label>
          </div>

          {exigeCiclo && (
            <section className="ficha-secao ciclo-secao" aria-labelledby="ciclo-titulo">
              <h3 id="ciclo-titulo">
                Ciclo menstrual — obrigatório
                {ehSexoFeminino(paciente.sexo) ? "" : " (sexo não informado no cadastro)"}
              </h3>
              <p className="form-dica">
                Para ler os hormônios femininos na fase certa do ciclo, informe a data da
                última menstruação (DUM) — cruzada com a data da coleta, ela diz o dia e a
                fase (menstrual 1–5, folicular 6–13, ovulatória ≈14, lútea 15–28) — ou
                marque que ela já fez menopausa.
              </p>
              <div className="ciclo-opcoes" role="radiogroup" aria-label="Situação do ciclo">
                <label className="ciclo-opcao">
                  <input
                    type="radio"
                    name="situacao-ciclo"
                    checked={situacaoCiclo === "dum"}
                    onChange={() => setSituacaoCiclo("dum")}
                  />
                  <span>
                    <strong>Informar a DUM</strong> — data da última menstruação
                  </span>
                </label>
                {situacaoCiclo === "dum" && (
                  <label className="filtro ciclo-dum">
                    <span>Data da última menstruação (DUM) *</span>
                    <input
                      type="date"
                      value={dum}
                      max={dataColeta || undefined}
                      onChange={(e) => setDum(e.target.value)}
                      required
                    />
                  </label>
                )}
                <label className="ciclo-opcao">
                  <input
                    type="checkbox"
                    checked={situacaoCiclo === "menopausa"}
                    onChange={(e) => setSituacaoCiclo(e.target.checked ? "menopausa" : "")}
                  />
                  <span>
                    <strong>Já fez menopausa</strong> — hormônios lidos sem fase do ciclo
                  </span>
                </label>
                <label className="ciclo-opcao">
                  <input
                    type="radio"
                    name="situacao-ciclo"
                    checked={situacaoCiclo === "nao_aplica"}
                    onChange={() => setSituacaoCiclo("nao_aplica")}
                  />
                  <span>
                    <strong>Não se aplica</strong> — só para casos como histerectomia; fica
                    registrado na análise
                  </span>
                </label>
              </div>
              {calculoCiclo && !erroCiclo && (
                <p className="form-dica">
                  Coleta no <strong>dia {calculoCiclo.diaCiclo} do ciclo</strong>
                  {calculoCiclo.fase
                    ? `, fase ${calculoCiclo.fase.rotulo.toLowerCase()} (${calculoCiclo.fase.dias.toLowerCase()}).`
                    : ", acima dos 28 dias do ciclo médio — sem fase atribuída."}
                </p>
              )}
              {contextoCicloPrevia && <LinhaCiclo contexto={contextoCicloPrevia} />}
              {erroCiclo && (
                <div className="aviso aviso-atencao" role="alert">
                  <p>{erroCiclo}</p>
                </div>
              )}
            </section>
          )}

          <UploadLaudo
            marcadoresJaLancados={resultados.map((r) => r.marcador_id)}
            dataColetaAtual={dataColeta}
            aoAceitar={(resultado) =>
              setResultados((atual) =>
                atual.some((r) => r.marcador_id === resultado.marcador_id)
                  ? atual
                  : [...atual, resultado],
              )
            }
            aoRegistrarAuditoria={(item) =>
              setAuditoriaItens((atual) => [
                ...atual.filter((a) => a.marcador_id !== item.marcador_id),
                item,
              ])
            }
            aoSugerirColeta={(data, lab) => {
              if (data && !dataColeta) setDataColeta(data);
              if (lab && !laboratorio) setLaboratorio(lab);
            }}
            aoCarregarLaudo={setLaudoMeta}
          />

          <div className="lancamento">
            <label className="filtro lancamento-busca">
              <span>Buscar marcador (nome ou sinônimo)</span>
              <input
                type="search"
                value={buscaMarcador}
                onChange={(e) => {
                  setBuscaMarcador(e.target.value);
                  setMarcadorEscolhido(null);
                }}
                placeholder="Ex.: Vitamina D, TGO, AST, ferritina..."
              />
            </label>
            {sugestoesMarcador.length > 0 && (
              <div className="sugestoes sugestoes-marcador">
                {sugestoesMarcador.map((marcador) => (
                  <button
                    key={marcador.id}
                    type="button"
                    onClick={() => escolherMarcador(marcador)}
                  >
                    <strong>{marcador.nome}</strong>
                    <span>
                      {marcador.grupo} · {marcador.unidade_padrao}
                      {marcador.faixa_funcional
                        ? ` · faixa funcional ${marcador.faixa_funcional.min}–${marcador.faixa_funcional.max} ${marcador.faixa_funcional.unidade}`
                        : " · faixa funcional pendente"}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {marcadorEscolhido && (
              <div className="lancamento-valor">
                <p>
                  <strong>{marcadorEscolhido.nome}</strong> · {marcadorEscolhido.grupo} ·
                  unidade {marcadorEscolhido.unidade_padrao}
                  {marcadorEscolhido.faixa_funcional ? (
                    <>
                      {" "}
                      · faixa funcional {marcadorEscolhido.faixa_funcional.min}–
                      {marcadorEscolhido.faixa_funcional.max}{" "}
                      {marcadorEscolhido.faixa_funcional.unidade}
                    </>
                  ) : (
                    <> · <span className="selo selo-incompleta">Faixa funcional pendente</span></>
                  )}
                </p>
                <div className="lancamento-linha">
                  <label className="filtro">
                    <span>
                      {marcadorEscolhido.tipo_resultado === "quantitativo"
                        ? `Valor em ${marcadorEscolhido.unidade_padrao}`
                        : "Resultado como está no laudo"}
                    </span>
                    <input
                      type="text"
                      inputMode={
                        marcadorEscolhido.tipo_resultado === "quantitativo" ? "decimal" : "text"
                      }
                      value={valorTexto}
                      onChange={(e) => setValorTexto(e.target.value)}
                      placeholder={
                        marcadorEscolhido.tipo_resultado === "quantitativo"
                          ? "Ex.: 38"
                          : "Ex.: Negativo"
                      }
                    />
                  </label>
                  <button type="button" className="botao-primario" onClick={adicionarResultado}>
                    <Plus size={16} aria-hidden /> Adicionar resultado
                  </button>
                </div>
                {avisoAbsurdo && (
                  <div className="aviso aviso-atencao" role="alert">
                    <p>{avisoAbsurdo}</p>
                  </div>
                )}
                {valorNumero !== null && (
                  <BarraLeitura marcador={marcadorEscolhido} valor={valorNumero} contextoCiclo={contextoCicloPrevia} />
                )}
              </div>
            )}
          </div>

          <h3 className="meus-secao-titulo">
            Resultados lançados ({resultados.length})
          </h3>
          {resultados.length === 0 ? (
            <p className="descricao">
              Nenhum resultado lançado ainda. Busque o primeiro marcador acima — por
              exemplo, Vitamina D.
            </p>
          ) : (
            <ul className="ficha-lista historico-lista">
              {resultados.map((resultado) => {
                const marcador = buscarMarcador(resultado.marcador_id);
                if (!marcador) return null;
                const leitura = lerResultado(marcador, resultado, contextoCicloPrevia);
                return (
                  <li key={resultado.marcador_id}>
                    <span>
                      <strong>{marcador.nome}:</strong>{" "}
                      {resultado.valor !== null
                        ? `${formatarNumero(resultado.valor)} ${resultado.unidade}`
                        : resultado.valor_texto}{" "}
                      <span className="composicao-nota">· {leitura.titulo}</span>
                      {leitura.rotuloQuartil && (
                        <span className="composicao-nota"> · {leitura.rotuloQuartil}</span>
                      )}
                    </span>
                    <button
                      type="button"
                      className="botao-icone botao-icone-perigo"
                      aria-label={`Remover ${marcador.nome}`}
                      onClick={() =>
                        setResultados((atual) =>
                          atual.filter((r) => r.marcador_id !== resultado.marcador_id),
                        )
                      }
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(2)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Paciente
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={resultados.length === 0 || Boolean(erroCiclo)}
              title={erroCiclo ?? undefined}
              onClick={() => setEtapa(4)}
            >
              Conferir antes de gerar <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 4 && paciente && (
        <>
          <h2>Conferência item a item</h2>
          <p className="descricao">
            Confira cada resultado lançado para <strong>{paciente.nome}</strong>
            {dataColeta ? `, coleta em ${dataColeta.split("-").reverse().join("/")}` : ""}
            {laboratorio ? `, laboratório ${laboratorio}` : ""}. Nada é analisado nem
            salvo sem a sua confirmação — é esta conferência que evita perder exame em
            silêncio.
          </p>
          <p className="descricao">
            Serviços: {servicos.map(rotuloServico).join("; ") || "nenhum marcado"}.
          </p>
          {contextoCicloPrevia && (
            <section className="ficha-secao ciclo-secao" aria-label="Ciclo menstrual da análise">
              <h3>Ciclo menstrual</h3>
              <LinhaCiclo contexto={contextoCicloPrevia} />
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setEtapa(3)}
              >
                Corrigir DUM / menopausa
              </button>
            </section>
          )}
          <ul className="ficha-lista historico-lista">
            {resultados.map((resultado) => {
              const marcador = buscarMarcador(resultado.marcador_id);
              if (!marcador) return null;
              const leitura = lerResultado(marcador, resultado, contextoCicloPrevia);
              return (
                <li key={resultado.marcador_id}>
                  <span>
                    <strong>{marcador.nome}</strong> ({marcador.grupo}):{" "}
                    {resultado.valor !== null
                      ? `${formatarNumero(resultado.valor)} ${resultado.unidade}`
                      : resultado.valor_texto}
                    <span className="composicao-nota"> · {leitura.titulo}</span>
                  </span>
                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => setEtapa(3)}
                  >
                    <Pill size={15} aria-hidden /> Editar no lançamento
                  </button>
                </li>
              );
            })}
          </ul>
          {(() => {
            const razoes = calcularRazoes(
              resultados,
              (id) => buscarMarcador(id)?.unidade_padrao ?? "",
            );
            return razoes.length > 0 ? (
              <section className="ficha-secao" aria-label="Razões calculadas">
                <h3>Razões calculadas da mesma coleta</h3>
                <ul className="ficha-lista">
                  {razoes.map((razao) => (
                    <li key={razao.definicao.id}>{razao.texto}</li>
                  ))}
                </ul>
              </section>
            ) : null;
          })()}
          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(3)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Exame
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={gerando || resultados.length === 0}
              onClick={() => void gerarRelatorio()}
            >
              {gerando ? "Gerando relatório..." : "Confirmar e gerar relatório"}
            </button>
          </div>
          <p className="nota-honesta">
            O relatório nasce como rascunho editável por você, cruzando os resultados com
            a anamnese. Sugestões de ativos e protocolos são para a sua avaliação — nunca
            prescrição automática.
          </p>
        </>
      )}

      {cadastrando && (
        <FormularioPaciente
          aoFechar={() => setCadastrando(false)}
          aoSalvar={(salvo) => {
            setCadastrando(false);
            setPacientes((atual) =>
              [...(atual ?? []), salvo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
            );
            selecionarPaciente(salvo);
          }}
        />
      )}

      <p className="nota-honesta">
        Prefere ver a biblioteca antes?{" "}
        <Link className="link-acao" href="/bibliotecas/marcadores">
          Abrir Biblioteca de Marcadores
        </Link>
        .
      </p>
    </section>
  );
}
