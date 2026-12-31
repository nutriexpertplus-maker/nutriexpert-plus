"use client";

import { useMemo, useState } from "react";
import { Apple, Plus, RefreshCw, Save, Search, ShoppingBasket, Trash2 } from "lucide-react";
import { anamneseCompleta, idadeEmAnos, rotulosObjetivos, type Analise, type Paciente, type ResultadoAnalise } from "@/lib/fase-b";
import { buscarMarcador, faixaAnalisePara } from "@/lib/marcadores";
import { salvarPlanoAlimentar } from "@/lib/fase-b-dados";
import {
  CRITERIO_SUBGRUPO,
  ROTULOS_DECISAO_REINTRODUCAO,
  ROTULOS_FASE_ELIMINACAO,
  ROTULOS_SUBGRUPO,
  avisosReintroducao,
  hidratacaoCandidata,
  itensEmRetirada,
  listaDeCompras,
  normalizarPlano,
  proteinasRotacaoDisponiveis,
  rodizioProteinas,
  somarNutrientes,
  termosEvitarDoPlano,
  tmbCandidata,
  type Alimento,
  type AnamneseAlimentar,
  type DecisaoReintroducao,
  type EliminacaoReintroducao,
  type FaseEliminacao,
  type ItemPlanoAlimentar,
  type ModoPlanoAlimentar,
  type OrigemItemPlano,
  type PlanoAlimentarSalvo,
  type RegistroReintroducao,
  type Substituto,
} from "@/lib/plano-alimentar";

const CAMPOS_ANAMNESE: {
  chave: keyof Omit<AnamneseAlimentar, "atualizado_em">;
  rotulo: string;
  dica: string;
  longo?: boolean;
}[] = [
  { chave: "refeicoes_usuais", rotulo: "Refeições usuais e horários", dica: "Ex.: café 7h, almoço 12h, lanche 16h, jantar 20h", longo: true },
  { chave: "alimentos_frequentes", rotulo: "Alimentos frequentes (usuais)", dica: "Separe por vírgula: arroz, feijão, ovo, banana...", longo: true },
  { chave: "gostos", rotulo: "Gostos", dica: "O que a pessoa gosta muito de comer", longo: true },
  { chave: "aversoes", rotulo: "Aversões", dica: "O que não gosta — sai das substituições sugeridas", longo: true },
  { chave: "alergias_intolerancias", rotulo: "Alergias / intolerâncias", dica: "Ex.: leite, glúten, amendoim — sai das substituições", longo: true },
  { chave: "orcamento", rotulo: "Orçamento para comida", dica: "Ex.: R$ 600/mês; plano precisa caber no bolso" },
  { chave: "quem_cozinha", rotulo: "Quem cozinha / tempo para cozinhar", dica: "Ex.: ela mesma, 30 min à noite", longo: true },
  { chave: "onde_compra", rotulo: "Onde compra", dica: "Mercado, feira, sacolão, entrega..." },
  { chave: "rotina_horarios", rotulo: "Rotina e horários", dica: "Trabalho, plantão, come fora...", longo: true },
  { chave: "marmita", rotulo: "Marmita / come fora", dica: "Ex.: leva marmita seg–sex" },
  { chave: "adicoes_possiveis", rotulo: "O que conseguiria adicionar", dica: "Separe por vírgula: fruta no lanche, salada no almoço...", longo: true },
  { chave: "objetivo", rotulo: "Objetivo", dica: "O que busca com a alimentação", longo: true },
];

function planoInicial(paciente: Paciente): PlanoAlimentarSalvo {
  const plano = normalizarPlano(paciente.anamnese?.plano_alimentar);
  const respostas = paciente.anamnese?.completa?.respostas ?? {};
  const texto = (id: string) => {
    const valor = respostas[id];
    return Array.isArray(valor) ? valor.join(", ") : (valor ?? "");
  };
  const mapa: [keyof AnamneseAlimentar, string][] = [
    ["refeicoes_usuais", "refeicoes_usuais"],
    ["alimentos_frequentes", "alimentos_frequentes"],
    ["gostos", "gostos_alimentares"],
    ["aversoes", "aversoes_alimentares"],
    ["alergias_intolerancias", "alergias_intolerancias_alimentares"],
    ["orcamento", "orcamento_alimentacao"],
    ["quem_cozinha", "quem_cozinha"],
    ["onde_compra", "onde_compra"],
    ["rotina_horarios", "rotina_horarios_alimentacao"],
    ["marmita", "marmita"],
    ["adicoes_possiveis", "adicoes_possiveis"],
    ["objetivo", "objetivo_alimentar"],
  ];
  for (const [chave, id] of mapa) {
    if (!plano.anamnese[chave]?.trim() && texto(id).trim()) {
      plano.anamnese[chave] = texto(id).trim();
    }
  }
  if (!plano.anamnese.alergias_intolerancias.trim() && paciente.anamnese?.alergias) {
    plano.anamnese.alergias_intolerancias = paciente.anamnese.alergias;
  }
  if (!plano.anamnese.objetivo.trim() && paciente.anamnese?.objetivo) {
    plano.anamnese.objetivo = paciente.anamnese.objetivo;
  }
  return plano;
}

function formatar(valor: number, casas = 0): string {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

let contadorItem = 0;
function novoIdItem(): string {
  contadorItem += 1;
  return `item-${Date.now()}-${contadorItem}`;
}

export default function PlanoAlimentarPaciente({
  paciente,
  analises = [],
  resultados: resultadosExames = [],
  aoSalvar,
}: {
  paciente: Paciente;
  analises?: Analise[];
  resultados?: ResultadoAnalise[];
  aoSalvar: (paciente: Paciente) => void;
}) {
  const [plano, setPlano] = useState<PlanoAlimentarSalvo>(() => planoInicial(paciente));
  const [refeicaoAtiva, setRefeicaoAtiva] = useState(plano.refeicoes[2]?.id ?? plano.refeicoes[0].id);
  const [busca, setBusca] = useState("");
  const [subgrupoFiltro, setSubgrupoFiltro] = useState("");
  const [resultados, setResultados] = useState<Alimento[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [origemNovo, setOrigemNovo] = useState<OrigemItemPlano>("usual");
  const [substitutos, setSubstitutos] = useState<Record<string, Substituto[]>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [novoSuspeito, setNovoSuspeito] = useState("");
  const [gerando, setGerando] = useState(false);
  const [confirmandoGerar, setConfirmandoGerar] = useState(false);
  const [avisoGeracao, setAvisoGeracao] = useState<string | null>(null);

  const todosItens = useMemo(
    () => plano.refeicoes.flatMap((refeicao) => refeicao.itens),
    [plano],
  );
  const totaisDia = useMemo(() => somarNutrientes(todosItens), [todosItens]);
  const compras = useMemo(() => listaDeCompras(plano), [plano]);

  const respostas = paciente.anamnese?.completa?.respostas ?? {};
  const numeroResposta = (id: string) => {
    const valor = respostas[id];
    const texto = Array.isArray(valor) ? valor[0] : valor;
    const numero = Number(String(texto ?? "").replace(",", ".").replace(/[^\d.]/g, ""));
    return Number.isFinite(numero) ? numero : 0;
  };
  const tmb = tmbCandidata({
    sexo: paciente.sexo,
    pesoKg: numeroResposta("peso_kg"),
    alturaCm: numeroResposta("altura_cm"),
    idadeAnos: idadeEmAnos(paciente.data_nascimento) ?? 0,
  });

  function atualizarAnamnese(chave: keyof AnamneseAlimentar, valor: string) {
    setSalvo(false);
    setPlano((atual) => ({
      ...atual,
      anamnese: { ...atual.anamnese, [chave]: valor },
    }));
  }

  function atualizarEliminacao(mudanca: Partial<EliminacaoReintroducao>) {
    setSalvo(false);
    setPlano((atual) => ({
      ...atual,
      eliminacao: { ...atual.eliminacao, ...mudanca },
    }));
  }

  function atualizarRegistro(id: string, mudanca: Partial<RegistroReintroducao>) {
    atualizarEliminacao({
      reintroducoes: plano.eliminacao.reintroducoes.map((registro) =>
        registro.id === id ? { ...registro, ...mudanca } : registro,
      ),
    });
  }

  const conflitosRetirada = itensEmRetirada(plano);
  const idsEmRetirada = new Set(conflitosRetirada.map((conflito) => conflito.item.id));
  const avisos = avisosReintroducao(plano.eliminacao.reintroducoes);
  const proteinasDisponiveis = proteinasRotacaoDisponiveis(plano);
  const rodizio = rodizioProteinas(plano.eliminacao.rotacao_proteinas.selecionadas);
  const hidratacao = hidratacaoCandidata(numeroResposta("peso_kg"));

  async function buscar(consulta = busca) {
    setBuscando(true);
    setErro(null);
    try {
      const params = new URLSearchParams({ q: consulta });
      if (subgrupoFiltro) params.set("subgrupo", subgrupoFiltro);
      const resposta = await fetch(`/api/alimentos?${params.toString()}`);
      const dados = (await resposta.json()) as {
        alimentos?: Alimento[];
        erro?: string;
      };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível buscar alimentos.");
      setResultados(dados.alimentos ?? []);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível buscar alimentos.");
    } finally {
      setBuscando(false);
    }
  }

  function adicionar(alimento: Alimento, origem = origemNovo) {
    const medida = alimento.medidas_caseiras[0];
    const item: ItemPlanoAlimentar = {
      id: novoIdItem(),
      alimento_id: alimento.id,
      nome: alimento.nome,
      preparacao: alimento.preparacao,
      categoria: alimento.categoria,
      subgrupo: alimento.subgrupo,
      gramas: medida ? Math.round(medida.gramas) : 100,
      medida_caseira: medida ? `1 × ${medida.medida}` : "",
      origem,
      observacao: "",
      nutrientes_100g: alimento.nutrientes_100g,
    };
    setSalvo(false);
    setPlano((atual) => ({
      ...atual,
      refeicoes: atual.refeicoes.map((refeicao) =>
        refeicao.id === refeicaoAtiva
          ? { ...refeicao, itens: [...refeicao.itens, item] }
          : refeicao,
      ),
    }));
  }

  function atualizarItem(refeicaoId: string, itemId: string, mudanca: Partial<ItemPlanoAlimentar>) {
    setSalvo(false);
    setPlano((atual) => ({
      ...atual,
      refeicoes: atual.refeicoes.map((refeicao) =>
        refeicao.id === refeicaoId
          ? {
              ...refeicao,
              itens: refeicao.itens.map((item) =>
                item.id === itemId ? { ...item, ...mudanca } : item,
              ),
            }
          : refeicao,
      ),
    }));
  }

  function removerItem(refeicaoId: string, itemId: string) {
    setSalvo(false);
    setPlano((atual) => ({
      ...atual,
      refeicoes: atual.refeicoes.map((refeicao) =>
        refeicao.id === refeicaoId
          ? { ...refeicao, itens: refeicao.itens.filter((item) => item.id !== itemId) }
          : refeicao,
      ),
    }));
  }

  async function verSubstitutos(item: ItemPlanoAlimentar) {
    setErro(null);
    try {
      // Aversões, alergias e, no modo eliminação, os suspeitos em
      // retirada saem das substituições sugeridas.
      const evitar = termosEvitarDoPlano(plano);
      const params = new URLSearchParams({
        substitutos: item.alimento_id,
        gramas: String(item.gramas),
        evitar,
      });
      const resposta = await fetch(`/api/alimentos?${params.toString()}`);
      const dados = (await resposta.json()) as {
        substitutos?: Substituto[];
        erro?: string;
      };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível buscar substituições.");
      setSubstitutos((atual) => ({ ...atual, [item.id]: dados.substitutos ?? [] }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível buscar substituições.");
    }
  }

  function trocarPorSubstituto(
    refeicaoId: string,
    item: ItemPlanoAlimentar,
    substituto: Substituto,
  ) {
    atualizarItem(refeicaoId, item.id, {
      alimento_id: substituto.alimento.id,
      nome: substituto.alimento.nome,
      preparacao: substituto.alimento.preparacao,
      categoria: substituto.alimento.categoria,
      subgrupo: substituto.alimento.subgrupo,
      gramas: substituto.gramasEquivalentes,
      medida_caseira: substituto.medidaSugerida,
      nutrientes_100g: substituto.alimento.nutrientes_100g,
    });
    setSubstitutos((atual) => ({ ...atual, [item.id]: [] }));
  }

  // Marcadores fora da faixa na coleta mais recente, para o
  // gerador ajustar escolhas (ex.: glicose alta -> integral).
  function marcadoresAlteradosRecentes(): string[] {
    if (!analises.length || !resultadosExames.length) return [];
    const ordenadas = [...analises].sort((a, b) =>
      (a.data_coleta ?? a.created_at).localeCompare(b.data_coleta ?? b.created_at),
    );
    const ultima = ordenadas[ordenadas.length - 1];
    const nomes: string[] = [];
    for (const resultado of resultadosExames.filter((r) => r.analise_id === ultima.id)) {
      if (resultado.valor === null) continue;
      const marcador = buscarMarcador(resultado.marcador_id);
      if (!marcador) continue;
      const faixa = faixaAnalisePara(marcador, paciente.sexo);
      if (!faixa) continue;
      if (
        (faixa.min !== null && resultado.valor < faixa.min) ||
        (faixa.max !== null && resultado.valor > faixa.max)
      ) {
        nomes.push(marcador.nome);
      }
    }
    return nomes;
  }

  async function gerarPlanoSimples() {
    if (todosItens.length > 0 && !confirmandoGerar) {
      setConfirmandoGerar(true);
      setAvisoGeracao(
        "Já há refeições montadas. Gerar de novo substitui as refeições pelo plano simples (anamnese, modo e meta ficam). Toque de novo para confirmar.",
      );
      return;
    }
    setConfirmandoGerar(false);
    setGerando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/alimentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plano,
          contexto: {
            objetivos: rotulosObjetivos(paciente.anamnese?.objetivos_paciente),
            queixas: anamneseCompleta(paciente.anamnese).queixas_principais,
            marcadoresAlterados: marcadoresAlteradosRecentes(),
          },
        }),
      });
      const dados = (await resposta.json()) as {
        plano?: PlanoAlimentarSalvo;
        erro?: string;
      };
      if (!resposta.ok || !dados.plano) {
        throw new Error(dados.erro ?? "Não foi possível gerar o plano simples.");
      }
      setPlano(normalizarPlano(dados.plano));
      setSalvo(false);
      setAvisoGeracao(
        "Plano simples gerado com os usuais, objetivos, queixas e marcadores alterados. Personalize porções e trocas e toque em Salvar anamnese e plano.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o plano simples.");
    } finally {
      setGerando(false);
    }
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const paraSalvar: PlanoAlimentarSalvo = {
        ...plano,
        atualizado_em: new Date().toISOString(),
        anamnese: { ...plano.anamnese, atualizado_em: new Date().toISOString() },
      };
      const atualizado = await salvarPlanoAlimentar(paciente.id, paraSalvar);
      setPlano(paraSalvar);
      setSalvo(true);
      aoSalvar(atualizado);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o plano.");
    } finally {
      setSalvando(false);
    }
  }

  const chipsUsuais = plano.anamnese.alimentos_frequentes
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
  const chipsAdicoes = plano.anamnese.adicoes_possiveis
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

  return (
    <section className="ficha-secao plano-alimentar" aria-labelledby="plano-alimentar-titulo">
      <h3 id="plano-alimentar-titulo">
        <Apple size={19} aria-hidden /> Plano alimentar — a partir dos usuais
      </h3>
      <p className="descricao">
        Primeiro o que a pessoa já come; depois, adições que ela conseguiria fazer,
        por gosto e por bolso. Substituições sempre, do mesmo subgrupo, com porção
        equivalente e critério visível. Base de cálculo IBGE POF 2008-2009
        (por 100 g); subgrupos e porções iniciais de folhosos/frutas são sugestão
        para sua revisão. Sem meta calórica automática.
      </p>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      <h4>Anamnese alimentar</h4>
      <p className="form-dica">
        Também entra no link público de anamnese (seção “Anamnese alimentar”);
        o que a pessoa responder lá aparece aqui para você montar o plano.
      </p>
      <div className="form-grade">
        {CAMPOS_ANAMNESE.map((campo) => (
          <label key={campo.chave} className={`filtro ${campo.longo ? "form-largo" : ""}`}>
            {campo.rotulo}
            {campo.longo ? (
              <textarea
                rows={2}
                value={plano.anamnese[campo.chave]}
                placeholder={campo.dica}
                onChange={(e) => atualizarAnamnese(campo.chave, e.target.value)}
              />
            ) : (
              <input
                value={plano.anamnese[campo.chave]}
                placeholder={campo.dica}
                onChange={(e) => atualizarAnamnese(campo.chave, e.target.value)}
              />
            )}
          </label>
        ))}
      </div>

      <h4>Modo do plano</h4>
      <div className="plano-busca">
        <label className="filtro">
          Modo
          <select
            value={plano.modo}
            onChange={(e) => {
              setSalvo(false);
              setPlano((atual) => ({ ...atual, modo: e.target.value as ModoPlanoAlimentar }));
            }}
          >
            <option value="usual">Usual — a partir dos alimentos habituais</option>
            <option value="eliminacao_reintroducao">
              Eliminação e reintrodução — retirada de suspeitos e retorno um a um
            </option>
          </select>
        </label>
      </div>
      {plano.modo === "eliminacao_reintroducao" && (
        <div className="plano-eliminacao">
          <p className="descricao">
            Estrutura de estudo do curso Gabriel de Carvalho (módulos 1 e 2), em
            síntese própria: você seleciona os suspeitos, combina os prazos e
            decide cada retorno. Nada vem pré-marcado e nada é prescrição
            automática. Aversões e alergias da anamnese continuam fora das
            substituições, e alimento com alergia conhecida só volta com sua
            avaliação.
          </p>
          <div className="form-grade">
            <label className="filtro">
              Fase
              <select
                value={plano.eliminacao.fase}
                onChange={(e) => atualizarEliminacao({ fase: e.target.value as FaseEliminacao })}
              >
                {Object.entries(ROTULOS_FASE_ELIMINACAO).map(([id, rotulo]) => (
                  <option key={id} value={id}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="filtro">
              Início da retirada
              <input
                type="date"
                value={plano.eliminacao.data_inicio}
                onChange={(e) => atualizarEliminacao({ data_inicio: e.target.value })}
              />
            </label>
            <label className="filtro">
              Revisão combinada
              <input
                type="date"
                value={plano.eliminacao.data_revisao}
                onChange={(e) => atualizarEliminacao({ data_revisao: e.target.value })}
              />
            </label>
            <label className="filtro form-largo">
              Motivo / queixas que levaram à retirada
              <textarea
                rows={2}
                value={plano.eliminacao.motivo}
                placeholder="Ex.: distensão e pele, a investigar um a um"
                onChange={(e) => atualizarEliminacao({ motivo: e.target.value })}
              />
            </label>
          </div>

          <h4>Alimentos suspeitos em retirada</h4>
          <p className="form-dica">
            Candidatos para você marcar conforme a história da pessoa — marcar
            não é diagnóstico. Item do plano que casar com suspeito marcado é
            sinalizado para você trocar pela substituição, e sai da lista de
            compras enquanto estiver em retirada.
          </p>
          <div className="plano-suspeitos">
            {plano.eliminacao.suspeitos.map((suspeito) => (
              <label key={suspeito.id} className="plano-suspeito">
                <input
                  type="checkbox"
                  checked={suspeito.selecionado}
                  onChange={(e) =>
                    atualizarEliminacao({
                      suspeitos: plano.eliminacao.suspeitos.map((s) =>
                        s.id === suspeito.id ? { ...s, selecionado: e.target.checked } : s,
                      ),
                    })
                  }
                />{" "}
                {suspeito.nome}
              </label>
            ))}
          </div>
          <div className="plano-busca">
            <label className="filtro">
              Outro suspeito (nome livre)
              <input
                value={novoSuspeito}
                placeholder="Ex.: abacaxi, pimentão, tomate"
                onChange={(e) => setNovoSuspeito(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="botao-secundario"
              disabled={!novoSuspeito.trim()}
              onClick={() => {
                const nome = novoSuspeito.trim();
                atualizarEliminacao({
                  suspeitos: [
                    ...plano.eliminacao.suspeitos,
                    {
                      id: `suspeito-${Date.now()}`,
                      nome,
                      termos: nome,
                      selecionado: true,
                      observacao: "",
                    },
                  ],
                });
                setNovoSuspeito("");
              }}
            >
              <Plus size={15} aria-hidden /> Adicionar suspeito
            </button>
          </div>
          {conflitosRetirada.length > 0 && (
            <div className="aviso" role="status">
              <p>
                <strong>Conferir no plano:</strong>{" "}
                {conflitosRetirada
                  .map((c) => `${c.item.nome} (${c.refeicao}, suspeito: ${c.suspeito})`)
                  .join("; ")}
                . Use “Substituições” no item para trocar — o sistema não apaga
                nem troca sozinho.
              </p>
            </div>
          )}

          <h4>Reintrodução — um alimento por vez, com sintomas e data</h4>
          {avisos.map((aviso) => (
            <div key={aviso} className="aviso" role="status">
              <p>{aviso}</p>
            </div>
          ))}
          {plano.eliminacao.reintroducoes.map((registro) => (
            <div key={registro.id} className="plano-registro">
              <div className="form-grade">
                <label className="filtro">
                  Alimento testado
                  <input
                    value={registro.alimento}
                    placeholder="Ex.: ovo"
                    onChange={(e) => atualizarRegistro(registro.id, { alimento: e.target.value })}
                  />
                </label>
                <label className="filtro">
                  Data do teste
                  <input
                    type="date"
                    value={registro.data_teste}
                    onChange={(e) => atualizarRegistro(registro.id, { data_teste: e.target.value })}
                  />
                </label>
                <label className="filtro">
                  Porção testada
                  <input
                    value={registro.porcao}
                    placeholder="Ex.: 1 ovo no café"
                    onChange={(e) => atualizarRegistro(registro.id, { porcao: e.target.value })}
                  />
                </label>
                <label className="filtro">
                  Intensidade
                  <select
                    value={registro.intensidade}
                    onChange={(e) =>
                      atualizarRegistro(registro.id, {
                        intensidade: e.target.value as RegistroReintroducao["intensidade"],
                      })
                    }
                  >
                    <option value="">Não registrada</option>
                    <option value="leve">Leve</option>
                    <option value="moderada">Moderada</option>
                    <option value="intensa">Intensa</option>
                  </select>
                </label>
                <label className="filtro form-largo">
                  Sintomas observados (ou “nenhum”)
                  <textarea
                    rows={2}
                    value={registro.sintomas}
                    placeholder="Ex.: distensão e coceira; ou nenhum sintoma"
                    onChange={(e) => atualizarRegistro(registro.id, { sintomas: e.target.value })}
                  />
                </label>
                <label className="filtro">
                  Quando começou
                  <input
                    value={registro.quando_comecou}
                    placeholder="Ex.: 2 h depois; no dia seguinte"
                    onChange={(e) =>
                      atualizarRegistro(registro.id, { quando_comecou: e.target.value })
                    }
                  />
                </label>
                <label className="filtro">
                  Duração
                  <input
                    value={registro.duracao}
                    placeholder="Ex.: 1 dia"
                    onChange={(e) => atualizarRegistro(registro.id, { duracao: e.target.value })}
                  />
                </label>
                <label className="filtro">
                  Sua decisão
                  <select
                    value={registro.decisao}
                    onChange={(e) =>
                      atualizarRegistro(registro.id, {
                        decisao: e.target.value as DecisaoReintroducao,
                      })
                    }
                  >
                    {Object.entries(ROTULOS_DECISAO_REINTRODUCAO).map(([id, rotulo]) => (
                      <option key={id} value={id}>
                        {rotulo}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="filtro">
                  Próxima data combinada
                  <input
                    type="date"
                    value={registro.data_proxima}
                    onChange={(e) =>
                      atualizarRegistro(registro.id, { data_proxima: e.target.value })
                    }
                  />
                </label>
                <label className="filtro form-largo">
                  Observação
                  <input
                    value={registro.observacao}
                    onChange={(e) =>
                      atualizarRegistro(registro.id, { observacao: e.target.value })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="botao-secundario"
                onClick={() =>
                  atualizarEliminacao({
                    reintroducoes: plano.eliminacao.reintroducoes.filter(
                      (r) => r.id !== registro.id,
                    ),
                  })
                }
              >
                <Trash2 size={15} aria-hidden /> Remover registro
              </button>
            </div>
          ))}
          <button
            type="button"
            className="botao-secundario"
            onClick={() =>
              atualizarEliminacao({
                reintroducoes: [
                  ...plano.eliminacao.reintroducoes,
                  {
                    id: `reintroducao-${Date.now()}`,
                    alimento: "",
                    data_teste: "",
                    porcao: "",
                    sintomas: "",
                    intensidade: "",
                    quando_comecou: "",
                    duracao: "",
                    decisao: "aguardando",
                    data_proxima: "",
                    observacao: "",
                  },
                ],
              })
            }
          >
            <Plus size={15} aria-hidden /> Registrar teste de reintrodução
          </button>

          <h4>Rotação de proteínas</h4>
          <p className="form-dica">
            Marque as fontes que entram no rodízio. Aversões, alergias e
            suspeitos em retirada já ficam fora da lista de candidatas.
          </p>
          <div className="plano-suspeitos">
            {proteinasDisponiveis.map((proteina) => (
              <label key={proteina} className="plano-suspeito">
                <input
                  type="checkbox"
                  checked={plano.eliminacao.rotacao_proteinas.selecionadas.includes(proteina)}
                  onChange={(e) =>
                    atualizarEliminacao({
                      rotacao_proteinas: {
                        ...plano.eliminacao.rotacao_proteinas,
                        selecionadas: e.target.checked
                          ? [...plano.eliminacao.rotacao_proteinas.selecionadas, proteina]
                          : plano.eliminacao.rotacao_proteinas.selecionadas.filter(
                              (p) => p !== proteina,
                            ),
                      },
                    })
                  }
                />{" "}
                {proteina}
              </label>
            ))}
          </div>
          {rodizio.length > 0 && (
            <p className="descricao">
              Rodízio sugerido da semana (ajustável):{" "}
              {rodizio.map((dia) => `dia ${dia.dia}: ${dia.proteina.toLowerCase()}`).join(" · ")}.
            </p>
          )}
          <label className="filtro form-largo">
            Observação da rotação
            <input
              value={plano.eliminacao.rotacao_proteinas.observacao}
              placeholder="Ex.: peixe só no fim de semana, pelo bolso"
              onChange={(e) =>
                atualizarEliminacao({
                  rotacao_proteinas: {
                    ...plano.eliminacao.rotacao_proteinas,
                    observacao: e.target.value,
                  },
                })
              }
            />
          </label>

          <h4>Orientações da base (pirâmide) — editáveis</h4>
          <p className="form-dica">
            Textos sugeridos para você ajustar ao caso ou apagar. Entram no
            relatório só neste modo, do jeito que ficarem aqui.
          </p>
          {hidratacao && (
            <p className="descricao">
              {hidratacao.rotulo} Para o peso registrado:{" "}
              {formatar(hidratacao.minimoMl)}–{formatar(hidratacao.maximoMl)} ml/dia.{" "}
              <button
                type="button"
                className="botao-secundario"
                onClick={() =>
                  atualizarEliminacao({
                    orientacoes_base: {
                      ...plano.eliminacao.orientacoes_base,
                      hidratacao: `Água ao longo do dia, em torno de ${formatar(hidratacao.minimoMl)}–${formatar(hidratacao.maximoMl)} ml/dia, ajustando por sede, clima, atividade e rotina.`,
                    },
                  })
                }
              >
                Usar como texto editável
              </button>
            </p>
          )}
          <div className="form-grade">
            {(
              [
                ["hidratacao", "Hidratação"],
                ["sono", "Sono"],
                ["janela_alimentar", "Janela alimentar"],
                ["comida_de_verdade", "Comida de verdade"],
                ["outras", "Outras orientações de base"],
              ] as [keyof EliminacaoReintroducao["orientacoes_base"], string][]
            ).map(([chave, rotulo]) => (
              <label key={chave} className="filtro form-largo">
                {rotulo}
                <textarea
                  rows={2}
                  value={plano.eliminacao.orientacoes_base[chave]}
                  onChange={(e) =>
                    atualizarEliminacao({
                      orientacoes_base: {
                        ...plano.eliminacao.orientacoes_base,
                        [chave]: e.target.value,
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label className="filtro form-largo">
            Observação do processo
            <textarea
              rows={2}
              value={plano.eliminacao.observacao}
              onChange={(e) => atualizarEliminacao({ observacao: e.target.value })}
            />
          </label>
        </div>
      )}

      <h4>Montar o plano</h4>
      <div className="plano-busca">
        <button
          type="button"
          className="botao-primario"
          onClick={() => void gerarPlanoSimples()}
          disabled={gerando}
        >
          <Apple size={16} aria-hidden />{" "}
          {gerando
            ? "Gerando..."
            : confirmandoGerar
              ? "Confirmar: gerar plano simples"
              : "Gerar plano simples"}
        </button>
        <span className="form-dica">
          O sistema monta com os alimentos usuais, objetivos, queixas e
          marcadores alterados do exame mais recente — depois você personaliza.
        </span>
      </div>
      {avisoGeracao && (
        <div className="aviso" role="status">
          <p>{avisoGeracao}</p>
        </div>
      )}
      {plano.geracao && plano.geracao.notas.length > 0 && (
        <div className="aviso" role="status">
          {plano.geracao.notas.map((nota) => (
            <p key={nota}>{nota}</p>
          ))}
        </div>
      )}
      {(chipsUsuais.length > 0 || chipsAdicoes.length > 0) && (
        <div className="plano-chips">
          {chipsUsuais.map((chip) => (
            <button
              key={`usual-${chip}`}
              type="button"
              className="anamnese-chip"
              onClick={() => {
                setBusca(chip);
                setOrigemNovo("usual");
                void buscar(chip);
              }}
            >
              usual: {chip}
            </button>
          ))}
          {chipsAdicoes.map((chip) => (
            <button
              key={`adicao-${chip}`}
              type="button"
              className="anamnese-chip"
              onClick={() => {
                setBusca(chip);
                setOrigemNovo("adicao_viavel");
                void buscar(chip);
              }}
            >
              adição viável: {chip}
            </button>
          ))}
        </div>
      )}
      <div className="plano-busca">
        <label className="filtro">
          Refeição
          <select value={refeicaoAtiva} onChange={(e) => setRefeicaoAtiva(e.target.value)}>
            {plano.refeicoes.map((refeicao) => (
              <option key={refeicao.id} value={refeicao.id}>
                {refeicao.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="filtro">
          Buscar alimento na base IBGE
          <input
            value={busca}
            placeholder="Ex.: alface, arroz, feijão, banana, frango"
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void buscar();
            }}
          />
        </label>
        <label className="filtro">
          Subgrupo
          <select value={subgrupoFiltro} onChange={(e) => setSubgrupoFiltro(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(ROTULOS_SUBGRUPO).map(([id, rotulo]) => (
              <option key={id} value={id}>
                {rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className="filtro">
          Origem do item
          <select
            value={origemNovo}
            onChange={(e) => setOrigemNovo(e.target.value as OrigemItemPlano)}
          >
            <option value="usual">Alimento usual</option>
            <option value="adicao_viavel">Adição viável gradual</option>
            <option value="ajuste">Ajuste combinado</option>
          </select>
        </label>
        <button type="button" className="botao-secundario" onClick={() => void buscar()} disabled={buscando}>
          <Search size={16} aria-hidden /> {buscando ? "Buscando..." : "Buscar"}
        </button>
      </div>

      {resultados.length > 0 && (
        <ul className="plano-resultados">
          {resultados.map((alimento) => (
            <li key={alimento.id}>
              <span>
                <strong>{alimento.nome}</strong>
                {alimento.preparacao !== "Não se aplica" ? ` — ${alimento.preparacao}` : ""}
                <span className="composicao-nota">
                  {" "}
                  · {ROTULOS_SUBGRUPO[alimento.subgrupo] ?? alimento.subgrupo} ·{" "}
                  {alimento.nutrientes_100g.energia_kcal !== null
                    ? `${formatar(alimento.nutrientes_100g.energia_kcal ?? 0)} kcal/100 g`
                    : "energia sem dado"}
                  {alimento.medidas_caseiras[0]
                    ? ` · ${alimento.medidas_caseiras[0].medida} ≈ ${formatar(alimento.medidas_caseiras[0].gramas)} g`
                    : ""}
                </span>
              </span>
              <button type="button" className="botao-secundario" onClick={() => adicionar(alimento)}>
                <Plus size={15} aria-hidden /> Adicionar
              </button>
            </li>
          ))}
        </ul>
      )}

      {plano.refeicoes.map((refeicao) => {
        const totais = somarNutrientes(refeicao.itens);
        return (
          <div key={refeicao.id} className="plano-refeicao">
            <div className="plano-refeicao-cabecalho">
              <strong>{refeicao.nome}</strong>
              <label className="filtro plano-horario">
                Horário
                <input
                  value={refeicao.horario}
                  placeholder="Ex.: 12h"
                  onChange={(e) => {
                    setSalvo(false);
                    setPlano((atual) => ({
                      ...atual,
                      refeicoes: atual.refeicoes.map((r) =>
                        r.id === refeicao.id ? { ...r, horario: e.target.value } : r,
                      ),
                    }));
                  }}
                />
              </label>
              {refeicao.itens.length > 0 && (
                <span className="composicao-nota">
                  {totais
                    .map(
                      (t) =>
                        `${t.rotulo.toLowerCase()} ${formatar(t.total, t.chave === "energia_kcal" ? 0 : 1)} ${t.unidade}${t.itensComDado < t.itensTotal ? ` (${t.itensComDado}/${t.itensTotal})` : ""}`,
                    )
                    .join(" · ")}
                </span>
              )}
            </div>
            {refeicao.itens.length === 0 ? (
              <p className="descricao">Nenhum alimento ainda nesta refeição.</p>
            ) : (
              <ul className="plano-itens">
                {refeicao.itens.map((item) => (
                  <li key={item.id} className="plano-item">
                    <div className="plano-item-linha">
                      <span>
                        <strong>{item.nome}</strong>
                        {item.preparacao !== "Não se aplica" ? ` — ${item.preparacao}` : ""}
                        <span className="selo plano-selo">
                          {item.origem === "usual"
                            ? "usual"
                            : item.origem === "adicao_viavel"
                              ? "adição viável"
                              : "ajuste"}
                        </span>
                        {idsEmRetirada.has(item.id) && (
                          <span className="selo plano-selo">em retirada — conferir troca</span>
                        )}
                        <span className="composicao-nota">
                          {" "}
                          {ROTULOS_SUBGRUPO[item.subgrupo] ?? item.subgrupo} · substituição:{" "}
                          {CRITERIO_SUBGRUPO[item.subgrupo]?.rotulo}
                        </span>
                      </span>
                      <label className="filtro plano-gramas">
                        Gramas
                        <input
                          type="number"
                          min={1}
                          value={item.gramas}
                          onChange={(e) =>
                            atualizarItem(refeicao.id, item.id, {
                              gramas: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                        />
                      </label>
                      <label className="filtro plano-medida">
                        Medida caseira
                        <input
                          value={item.medida_caseira}
                          placeholder="Ex.: 1 xícara de folhas"
                          onChange={(e) =>
                            atualizarItem(refeicao.id, item.id, {
                              medida_caseira: e.target.value,
                            })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="botao-secundario"
                        onClick={() => void verSubstitutos(item)}
                      >
                        <RefreshCw size={15} aria-hidden /> Substituições
                      </button>
                      <button
                        type="button"
                        className="botao-icone botao-icone-perigo"
                        aria-label={`Remover ${item.nome}`}
                        onClick={() => removerItem(refeicao.id, item.id)}
                      >
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </div>
                    {item.substituicoes && item.substituicoes.length > 0 && (
                      <p className="composicao-nota plano-substituicoes-geradas">
                        Substituições: {item.substituicoes.join("; ")}.
                      </p>
                    )}
                    {(substitutos[item.id] ?? []).length > 0 && (
                      <ul className="plano-substitutos">
                        {(substitutos[item.id] ?? []).map((substituto) => (
                          <li key={substituto.alimento.id}>
                            <span>
                              {substituto.alimento.nome}
                              {substituto.alimento.preparacao !== "Não se aplica"
                                ? ` — ${substituto.alimento.preparacao}`
                                : ""}
                              : <strong>{formatar(substituto.gramasEquivalentes)} g</strong>
                              {substituto.medidaSugerida ? ` (${substituto.medidaSugerida})` : ""}
                              <span className="composicao-nota"> · critério: {substituto.criterio}</span>
                            </span>
                            <button
                              type="button"
                              className="botao-secundario"
                              onClick={() => trocarPorSubstituto(refeicao.id, item, substituto)}
                            >
                              Trocar
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      <h4>Soma do dia e lista de compras</h4>
      {todosItens.length === 0 ? (
        <p className="descricao">Monte as refeições para ver a soma do dia e a lista de compras.</p>
      ) : (
        <>
          <p>
            {totaisDia
              .map(
                (t) =>
                  `${t.rotulo}: ${formatar(t.total, t.chave === "energia_kcal" ? 0 : 1)} ${t.unidade}${t.itensComDado < t.itensTotal ? ` (cobertura ${t.itensComDado}/${t.itensTotal} itens — ausente na tabela não é zero)` : ""}`,
              )
              .join(" · ")}
          </p>
          {tmb && (
            <p className="descricao">
              {tmb.rotulo} Valor calculado: {formatar(tmb.valor)} kcal/dia.
            </p>
          )}
          <ul className="plano-compras">
            {compras.map((item) => (
              <li key={item.nome}>
                <ShoppingBasket size={15} aria-hidden /> {item.nome}:{" "}
                {formatar(item.gramasSemana)} g/semana ({formatar(item.gramasDia)} g/dia ·{" "}
                {item.refeicoes.join(", ")})
              </li>
            ))}
          </ul>
        </>
      )}

      <h4>Meta do plano — só se você definir</h4>
      <p className="form-dica">
        O plano simples nasce sem meta fechada. Preencha quando decidir a meta
        na consulta; ela entra no relatório do jeito que ficar aqui.
      </p>
      <div className="form-grade">
        {(
          [
            ["energia_kcal", "Energia (kcal/dia)", "Ex.: 1800"],
            ["proteina_g", "Proteína (g/dia)", "Ex.: 110"],
            ["carboidrato_g", "Carboidrato (g/dia)", "Ex.: 180"],
            ["observacao", "Observação da meta", "Ex.: revisar em 4 semanas"],
          ] as const
        ).map(([chave, rotulo, dica]) => (
          <label key={chave} className="filtro">
            {rotulo}
            <input
              value={plano.meta[chave]}
              placeholder={dica}
              onChange={(e) => {
                setSalvo(false);
                setPlano((atual) => ({
                  ...atual,
                  meta: { ...atual.meta, [chave]: e.target.value },
                }));
              }}
            />
          </label>
        ))}
      </div>

      <label className="filtro form-largo">
        Observações do plano
        <textarea
          rows={3}
          value={plano.observacoes}
          placeholder="Ex.: começar pela adição da fruta; revisar em 2 semanas"
          onChange={(e) => {
            setSalvo(false);
            setPlano((atual) => ({ ...atual, observacoes: e.target.value }));
          }}
        />
      </label>

      <div className="card-acoes-botoes plano-acoes">
        <button type="button" className="botao-primario" onClick={() => void salvar()} disabled={salvando}>
          <Save size={16} aria-hidden /> {salvando ? "Salvando..." : "Salvar anamnese e plano"}
        </button>
        {salvo && <span className="selo">Salvo no cadastro da pessoa</span>}
      </div>
      <p className="descricao">
        O plano salvo preenche a seção “Plano alimentar” do relatório modelo na
        tela da análise, editável por você.
      </p>
    </section>
  );
}
