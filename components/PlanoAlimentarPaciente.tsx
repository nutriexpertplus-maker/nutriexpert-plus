"use client";

import { useMemo, useState } from "react";
import { Apple, Plus, RefreshCw, Save, Search, ShoppingBasket, Trash2 } from "lucide-react";
import { idadeEmAnos, type Paciente } from "@/lib/fase-b";
import { salvarPlanoAlimentar } from "@/lib/fase-b-dados";
import {
  CRITERIO_SUBGRUPO,
  ROTULOS_SUBGRUPO,
  listaDeCompras,
  normalizarPlano,
  somarNutrientes,
  tmbCandidata,
  type Alimento,
  type AnamneseAlimentar,
  type ItemPlanoAlimentar,
  type OrigemItemPlano,
  type PlanoAlimentarSalvo,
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
  aoSalvar,
}: {
  paciente: Paciente;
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
      const evitar = [plano.anamnese.aversoes, plano.anamnese.alergias_intolerancias]
        .filter(Boolean)
        .join(", ");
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

      <h4>Montar o plano</h4>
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
