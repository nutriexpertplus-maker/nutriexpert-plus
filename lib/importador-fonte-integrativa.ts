import type { CandidataIntegrativa, Marcador } from "@/lib/marcadores";
import { normalizar } from "@/lib/texto";

/**
 * Troca futura da base integrativa: o material completo que a
 * proprietária anexar entra como fonte nova versionada, com
 * conferência de diferenças. Candidata antiga vira "substituída"
 * sem apagar; faixa já decidida por ela NUNCA troca
 * automaticamente — divergência aparece e espera a decisão dela.
 */

export type FonteIntegrativaNova = {
  id: string;
  titulo: string;
  autor?: string;
  edicao_ano?: string;
  arquivo?: string;
  data_entrada: string;
  versao: number;
};

export type ItemFonteIntegrativa = {
  marcador_id_ou_nome: string;
  texto_original: string;
  min: number | null;
  max: number | null;
  unidade: string;
  contexto?: string;
  pagina_pdf?: number | null;
};

export type DiferencaFonte = {
  marcador_id: string | null;
  nome: string;
  tipo: "novo" | "confirma" | "diverge_candidata" | "diverge_decidida" | "sem_marcador";
  detalhe: string;
  item: ItemFonteIntegrativa;
};

function resolver(banco: Marcador[], nomeOuId: string): Marcador | undefined {
  const porId = banco.find((m) => m.id === nomeOuId);
  if (porId) return porId;
  const termo = normalizar(nomeOuId);
  return banco.find((m) =>
    [m.nome, ...m.sinonimos].some((nome) => normalizar(nome) === termo),
  );
}

export function conferirNovaFonteIntegrativa(
  banco: Marcador[],
  itens: ItemFonteIntegrativa[],
): DiferencaFonte[] {
  return itens.map((item) => {
    const marcador = resolver(banco, item.marcador_id_ou_nome);
    if (!marcador) {
      return {
        marcador_id: null,
        nome: item.marcador_id_ou_nome,
        tipo: "sem_marcador",
        detalhe: "Nome não casou com o banco: vira candidato novo, sem duplicar.",
        item,
      };
    }
    const governante = marcador.faixa_governante;
    if (governante?.estado === "decidida") {
      const confirma =
        governante.min === item.min && governante.max === item.max;
      return {
        marcador_id: marcador.id,
        nome: marcador.nome,
        tipo: confirma ? "confirma" : "diverge_decidida",
        detalhe: confirma
          ? "Confirma a faixa já decidida pela proprietária."
          : `Diverge da faixa decidida (${governante.texto_original}): não troca automaticamente; espera a decisão dela.`,
        item,
      };
    }
    if (!governante) {
      return {
        marcador_id: marcador.id,
        nome: marcador.nome,
        tipo: "novo",
        detalhe: "Marcador ainda sem faixa governante: item novo para aprovação.",
        item,
      };
    }
    const confirma = governante.min === item.min && governante.max === item.max;
    return {
      marcador_id: marcador.id,
      nome: marcador.nome,
      tipo: confirma ? "confirma" : "diverge_candidata",
      detalhe: confirma
        ? "Confirma a provisória atual."
        : `Diverge da provisória atual (${governante.texto_original}; ${governante.rotulo}).`,
      item,
    };
  });
}

/**
 * Aplica só os itens aprovados (por marcador_id). A candidata
 * provisória anterior fica marcada como substituída, com a fonte
 * nova citada; faixa decidida nunca é tocada.
 */
export function aplicarNovaFonteAprovada(
  banco: Marcador[],
  fonte: FonteIntegrativaNova,
  itens: ItemFonteIntegrativa[],
  aprovadosIds: string[],
): Marcador[] {
  const aprovados = new Set(aprovadosIds);
  return banco.map((marcador) => {
    const item = itens.find(
      (candidato) => resolver([marcador], candidato.marcador_id_ou_nome)?.id === marcador.id,
    );
    if (!item || !aprovados.has(marcador.id)) return marcador;
    if (marcador.faixa_governante?.estado === "decidida") return marcador;

    const candidatas: CandidataIntegrativa[] = marcador.camadas.integrativa.candidatas.map(
      (candidata) =>
        candidata.governante_provisoria
          ? {
              ...candidata,
              governante_provisoria: false,
              estado: `substituida_por_${fonte.id}_v${fonte.versao}`,
            }
          : candidata,
    );
    const nova: CandidataIntegrativa = {
      fonte_id: fonte.id,
      fonte: fonte.titulo,
      texto_original: item.texto_original,
      min: item.min,
      max: item.max,
      unidade: item.unidade,
      variantes_por_sexo: [],
      variantes_contexto: [],
      contexto: item.contexto ?? "",
      estado: "provisoria_governando",
      governante_provisoria: true,
      escolha_provisoria_motivo:
        `Fonte nova versionada (${fonte.id} v${fonte.versao}, entrada ${fonte.data_entrada}` +
        `${item.pagina_pdf ? `, pág. PDF ${item.pagina_pdf}` : ""}), aprovada pela proprietária; ` +
        "candidata anterior preservada como substituída.",
    };
    candidatas.push(nova);
    const governante = {
      min: item.min,
      max: item.max,
      unidade: item.unidade,
      fonte: fonte.titulo,
      fonte_id: fonte.id,
      estado: "provisoria" as const,
      rotulo: "integrativa provisória, aguardando sua revisão",
      texto_original: item.texto_original,
      contexto: item.contexto ?? "",
      variantes_por_sexo: [],
      variantes_contexto: [],
      escolha_provisoria_motivo: nova.escolha_provisoria_motivo,
    };
    return {
      ...marcador,
      faixa_governante: governante,
      camadas: {
        ...marcador.camadas,
        integrativa: { ...marcador.camadas.integrativa, candidatas, governante },
      },
    };
  });
}
