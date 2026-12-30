#!/usr/bin/env python3
"""Fichas novas marcadas do caderno "Sugestões de Fórmulas — Modulação
Intestinal" (Murilo Pereira / BioPhormula), aprovado pela Lucimar em
30/12/2026 (proposta seção 7). Síntese própria: descrição e indicação
entram como DECLARADAS pelo autor/fornecedor, nunca como evidência do
sistema; doses do caderno NÃO são copiadas (dose a conferir por ela).
Idempotente: rodar de novo não duplica ficha nem sinergia.
Registro em docs/murilo-formulas-polivitaminico-lipodetox.md.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CAMINHO = RAIZ / "data" / "ativos.json"
FONTE = (
    "Caderno Sugestões de Fórmulas — Modulação Intestinal, do Murilo "
    "Pereira (material de farmácia de manipulação associada, BioPhormula), "
    "aprovado pela proprietária em 30/12/2026."
)
DECLARADO = "Indicação declarada pelo autor/fornecedor, não evidência do sistema"


def ficha(descricao, o_que_e, beneficios, observacoes, contraindicacoes,
          sinergias, classificacao):
    return {
        "descricao_curta": descricao,
        "o_que_e": o_que_e,
        "beneficios": [f"{DECLARADO}: {b}" for b in beneficios],
        "observacoes": observacoes,
        "contraindicacoes": contraindicacoes,
        "sinergias": sinergias,
        "mecanismo": "",
        "pesquisas": [],
        "referencias_status": f"Fonte: {FONTE} Descrição e indicação são "
        "declaradas pelo autor/fornecedor; referências a revisar por você.",
        "interacoes": [],
        "interacoes_status": "Nenhuma interação documentada nesta ficha "
        "nova — a revisar por você.",
        "reconstituicao": "",
        "classificacao": classificacao,
        "dose_por_indicacao": [],
        "linha_tempo_resultados": [],
        "tabela_titulacao": [],
        "pendencias": [
            "Ficha nova marcada: conferir descrição, dose, contraindicações "
            "e se a indicação declarada entra na sua prática."
        ],
        "notas_importacao": [FONTE],
    }


def ativo(id_, nome, apelidos, categoria, relacoes, ficha_):
    return {
        "id": id_,
        "nome": nome,
        "apelidos": apelidos,
        "via": "oral",
        "categoria": categoria,
        "dose_tipica": "Dose a conferir — não copiada do caderno de fórmulas.",
        "evidencia": "",
        "meia_vida": "Não informada na fonte — a conferir.",
        "completude": "incompleta",
        "substancia_id": id_,
        "substancia_nome": nome,
        "selos": ["ficha_incompleta", "conferencia_pendente"],
        "componentes": [],
        "relacoes": relacoes,
        "ficha": ficha_,
        "protocolos_mencionados": [],
    }


NOVOS = [
    ativo(
        "epicor", "EpiCor",
        ["Epicor", "EpiCor (fermentado de Saccharomyces cerevisiae)"],
        "Ativo patenteado", ["beta-glucana", "wellmune"],
        ficha(
            "Fermentado de levedura (beta-glucanas e micronutrientes) citado "
            "como protetor do intestino delgado no caderno do Murilo.",
            "Ativo comercial obtido da fermentação de Saccharomyces "
            "cerevisiae; segundo o autor/fornecedor, reúne beta-glucanas, "
            "vitaminas, aminoácidos, minerais e antioxidantes. No caderno "
            "entra no bloco de protetores do intestino delgado (beta-glucanas), "
            "como alternativa ao Wellmune.",
            ["suporte ao sistema imunológico",
             "uso também por vegetarianos e veganos, segundo o fornecedor"],
            "Ficha nova marcada a partir do caderno do Murilo Pereira. "
            "Dose a conferir por você — não copiada. Alternativa OU ao "
            "Wellmune no modelo de modulação intestinal: escolher um.",
            "A revisar por você; cautela em alergia a levedura e em "
            "imunossupressão, gestação e amamentação sem avaliação.",
            ["EpiCor + Wellmune — alternativas OU declaradas no caderno do "
             "Murilo Pereira no bloco de beta-glucanas (escolher uma); "
             "combinação declarada pelo autor, não evidência do sistema."],
            "Fermentado de Saccharomyces cerevisiae (beta-glucanas)",
        ),
    ),
    ativo(
        "biointestil", "Biointestil",
        ["BIOintestil", "Biointestil (óleo essencial de Cymbopogon martinii)"],
        "Ativo patenteado", [],
        ficha(
            "Comercial citado no caderno do Murilo para SIBO e como "
            "coadjuvante na fibromialgia.",
            "Produto comercial que o caderno do Murilo Pereira coloca no "
            "tratamento da SIBO (supercrescimento bacteriano no intestino "
            "delgado), associado ao ômega 3, e também como coadjuvante na "
            "fibromialgia, associado a NAC e cloridrato de betaína. O "
            "caderno não detalha composição nem mecanismo nesta ficha.",
            ["uso declarado na SIBO, associado ao ômega 3",
             "uso declarado como coadjuvante na fibromialgia"],
            "Ficha nova marcada: comercial sem ficha até aqui, completado "
            "com a indicação declarada no caderno. Dose, tempo e composição "
            "a conferir por você — nada copiado como prescrição.",
            "A revisar por você; cautela em gestação, amamentação e uso de "
            "anticoagulantes/medicamentos contínuos sem avaliação.",
            ["Biointestil + Ômega 3 — combinação declarada no caderno do "
             "Murilo Pereira para SIBO; sinergia declarada pelo autor, "
             "não evidência do sistema.",
             "Biointestil + N-AcetilCisteína — combinação declarada no "
             "caderno do Murilo Pereira como coadjuvante na fibromialgia "
             "(com cloridrato de betaína); sinergia declarada pelo autor, "
             "não evidência do sistema."],
            "Produto comercial (composição a conferir)",
        ),
    ),
    ativo(
        "microbiomex", "Microbiomex",
        ["Microbiomex (extrato de Citrus sinensis)"],
        "Ativo patenteado", [],
        ficha(
            "Extrato de Citrus sinensis citado como prebiótico flavobiótico "
            "e precursor de butirato no caderno do Murilo.",
            "Segundo o autor/fornecedor, extrato de Citrus sinensis "
            "normalizado em hesperidina e iso-naringina, colocado no bloco "
            "de intestino grosso, precursores de butirato, recomposição da "
            "microbiota e reparo do epitélio intestinal.",
            ["antioxidante e precursor de butirato",
             "melhora declarada da esteatose hepática",
             "melhora declarada da produção de GLP-1"],
            "Ficha nova marcada: comercial sem ficha até aqui, completado "
            "com a descrição declarada no caderno. Dose e tempo a conferir "
            "por você — não copiados.",
            "A revisar por você; cautela em gestação, amamentação e "
            "medicamentos contínuos sem avaliação.",
            [],
            "Extrato de Citrus sinensis (flavonoides)",
        ),
    ),
    ativo(
        "ibs-care", "IBS Care",
        ["IBS Care (recomposição da microbiota)"],
        "Ativo patenteado", [],
        ficha(
            "Comercial citado como alternativa de recomposição da "
            "microbiota no caderno do Murilo.",
            "Produto comercial que o caderno do Murilo Pereira oferece como "
            "alternativa OU ao pool de cepas probióticas na recomposição da "
            "microbiota. O caderno não detalha composição nesta ficha.",
            ["recomposição da microbiota, como alternativa ao pool de cepas"],
            "Ficha nova marcada: comercial sem ficha até aqui. Composição e "
            "dose a conferir por você — não copiadas. No modelo, é escolha "
            "editável: pool de cepas OU IBS Care.",
            "A revisar por você; cautela em imunossupressão, gestação e "
            "amamentação sem avaliação.",
            [],
            "Produto comercial (composição a conferir)",
        ),
    ),
    ativo(
        "ganoderma-lucidum", "Ganoderma lucidum",
        ["Ganoderma", "Reishi", "Cogumelo reishi"],
        "Fitoterapico", [],
        ficha(
            "Cogumelo citado como prebiótico funcional no caderno do Murilo.",
            "Cogumelo medicinal que o caderno do Murilo Pereira coloca como "
            "prebiótico funcional, no bloco de intestino grosso, precursores "
            "de butirato e recomposição da microbiota.",
            ["prebiótico funcional, no bloco de recomposição da microbiota"],
            "Ficha nova marcada: estava sem ficha no modelo de modulação "
            "intestinal. Dose a conferir por você — não copiada.",
            "A revisar por você; cautela com anticoagulantes, "
            "imunossupressores, gestação e amamentação sem avaliação.",
            [],
            "Cogumelo medicinal (beta-glucanas e triterpenos)",
        ),
    ),
    ativo(
        "pool-bio-mamps", "Pool de BIO-MAMPs",
        ["BIO-MAMPs", "Pool de BIO-MAMP´s"],
        "Ativo patenteado", [],
        ficha(
            "Comercial citado como coadjuvante em doenças autoimunes no "
            "caderno do Murilo.",
            "Produto comercial que o caderno do Murilo Pereira coloca como "
            "coadjuvante em doenças autoimunes, com apresentação para "
            "crianças e para adultos. O caderno não detalha composição "
            "nesta ficha.",
            ["coadjuvante declarado em doenças autoimunes"],
            "Ficha nova marcada. Dose por público e tempo a conferir por "
            "você — não copiados. Doença autoimune pede acompanhamento "
            "médico; isto não substitui tratamento.",
            "A revisar por você; cautela em imunossupressão, gestação, "
            "amamentação e uso pediátrico sem avaliação.",
            [],
            "Produto comercial (composição a conferir)",
        ),
    ),
    ativo(
        "biosil", "BioSil",
        ["BioSil (ácido ortossilícico estabilizado em colina)", "ch-OSA"],
        "Ativo patenteado",
        ["nutricolin", "exsynutriment", "silicio-organico"],
        ficha(
            "Silício orgânico comercial citado para reparo intestinal no "
            "caderno do Murilo, alternativa ao Exsynutriment e ao Nutricolin.",
            "Ácido ortossilícico estabilizado em colina, mesma família do "
            "Nutricolin (que já cita BioSil como análogo internacional) e "
            "do Exsynutriment. No caderno entra no reparo intestinal, como "
            "alternativa OU entre os três silícios orgânicos comerciais.",
            ["reparo intestinal, no bloco de silício orgânico do caderno"],
            "Ficha nova marcada, ligada às fichas de Nutricolin, "
            "Exsynutriment e silício orgânico sem fundir. Dose a conferir "
            "por você — não copiada. No modelo: escolher um dos três.",
            "A revisar por você; cautela em gestação e amamentação sem "
            "avaliação.",
            [],
            "Ácido ortossilícico estabilizado em colina (ch-OSA)",
        ),
    ),
    ativo(
        "siliciumax", "Siliciumax",
        ["SILICIUMAX"],
        "Ativo patenteado", ["silicio-organico"],
        ficha(
            "Comercial da fórmula de reparo do epitélio intestinal do "
            "caderno do Murilo, com glutamina e glicina.",
            "Produto comercial que o caderno do Murilo Pereira coloca na "
            "fórmula para reparo do epitélio intestinal, associado a "
            "glutamina e glicina. O caderno não detalha composição nesta "
            "ficha.",
            ["reparo do epitélio intestinal, associado a glutamina e glicina"],
            "Ficha nova marcada. Dose e composição a conferir por você — "
            "não copiadas.",
            "A revisar por você; cautela em gestação e amamentação sem "
            "avaliação.",
            ["Siliciumax + Glutamina — combinação declarada no caderno do "
             "Murilo Pereira na fórmula de reparo do epitélio intestinal "
             "(com glicina); sinergia declarada pelo autor, não evidência "
             "do sistema."],
            "Produto comercial (composição a conferir)",
        ),
    ),
    ativo(
        "pectina", "Pectina",
        ["Pectina (fibra prebiótica)"],
        "Nutraceutico", [],
        ficha(
            "Fibra prebiótica das fibras juntas do caderno do Murilo, para "
            "estímulo à produção de butirato.",
            "Fibra solúvel fermentável que o caderno do Murilo Pereira "
            "combina com inulina, goma acácia e goma guar no bloco de "
            "fibras prebióticas.",
            ["estímulo declarado à produção de butirato, com as demais fibras"],
            "Ficha nova marcada. Dose a conferir por você — não copiada. "
            "Fibra pede água e distância de medicamentos.",
            "A revisar por você; cautela em obstrução intestinal e com "
            "medicamentos contínuos (distanciar a tomada).",
            ["Pectina + Inulina — fibras prebióticas juntas declaradas no "
             "caderno do Murilo Pereira para estímulo à produção de "
             "butirato; sinergia declarada pelo autor, não evidência do "
             "sistema."],
            "Fibra solúvel fermentável",
        ),
    ),
    ativo(
        "goma-guar", "Goma guar",
        ["Goma guar (fibra prebiótica)"],
        "Nutraceutico", [],
        ficha(
            "Fibra prebiótica das fibras juntas do caderno do Murilo, para "
            "estímulo à produção de butirato.",
            "Fibra solúvel que o caderno do Murilo Pereira combina com "
            "inulina, pectina e goma acácia no bloco de fibras prebióticas.",
            ["estímulo declarado à produção de butirato, com as demais fibras"],
            "Ficha nova marcada. Dose a conferir por você — não copiada. "
            "Fibra pede água e distância de medicamentos.",
            "A revisar por você; cautela em obstrução intestinal, disfagia "
            "e com medicamentos contínuos (distanciar a tomada).",
            ["Goma guar + Inulina — fibras prebióticas juntas declaradas "
             "no caderno do Murilo Pereira para estímulo à produção de "
             "butirato; sinergia declarada pelo autor, não evidência do "
             "sistema."],
            "Fibra solúvel",
        ),
    ),
    ativo(
        "espinheira-santa", "Espinheira-santa",
        ["Espinheira Santa", "Maytenus ilicifolia"],
        "Fitoterapico", [],
        ficha(
            "Planta citada para digestão e proteção gástrica no caderno do "
            "Murilo, em extrato seco ou tintura.",
            "Planta que o caderno do Murilo Pereira coloca no bloco de "
            "melhora da digestão e efeito detox, em extrato seco ou na "
            "tintura com guaçatonga e alecrim, como alternativas OU.",
            ["estímulo declarado à mucina e proteção gástrica"],
            "Ficha nova marcada: a tintura do modelo estava sem ficha. "
            "Forma e dose a conferir por você — não copiadas.",
            "A revisar por você; cautela em gestação (uso tradicional "
            "contraindicado), amamentação e medicamentos contínuos.",
            [],
            "Fitoterápico (Maytenus ilicifolia)",
        ),
    ),
    ativo(
        "betaina-hcl", "Betaína HCl",
        ["Cloridrato de betaína", "Betaine HCl"],
        "Nutraceutico", [],
        ficha(
            "Citada no modelo de modulação intestinal e, no caderno do "
            "Murilo, como coadjuvante na fibromialgia com Biointestil e NAC.",
            "Forma ácida da betaína usada como apoio à acidez gástrica e à "
            "digestão de proteínas; no caderno do Murilo Pereira entra na "
            "combinação declarada para fibromialgia.",
            ["apoio declarado à digestão, na combinação da fibromialgia"],
            "Ficha nova marcada: estava sem ficha no modelo. Dose a "
            "conferir por você — não copiada.",
            "Não combina com úlcera/gastrite ativa nem com inibidor de "
            "bomba de prótons sem avaliação; cautela em gestação e "
            "amamentação. A revisar por você.",
            ["Betaína HCl + Biointestil — combinação declarada no caderno "
             "do Murilo Pereira como coadjuvante na fibromialgia (com NAC); "
             "sinergia declarada pelo autor, não evidência do sistema."],
            "Cloridrato de betaína",
        ),
    ),
    ativo(
        "genisteina", "Genisteína",
        ["Genistein", "Isoflavona de soja (genisteína)"],
        "Nutraceutico", [],
        ficha(
            "Isoflavona da fórmula de estímulo à lipólise do caderno do "
            "Murilo, com curcumina, resveratrol, EGCG e piperina.",
            "Isoflavona presente na soja, que o caderno do Murilo Pereira "
            "combina na fórmula declarada de estímulo à lipólise e redução "
            "de gordura abdominal.",
            ["estímulo declarado à lipólise, na combinação do caderno"],
            "Ficha nova marcada. Dose a conferir por você — não copiada.",
            "A revisar por você; cautela em gestação, amamentação, "
            "histórico de câncer hormônio-dependente e terapia hormonal "
            "sem avaliação.",
            [],
            "Isoflavona",
        ),
    ),
]

# Sinergias declaradas acrescentadas a fichas que já existiam (Lipodetox).
SINERGIAS_EXISTENTES = {
    "morosil": [
        "Morosil + Cactin — combinação declarada no caderno do Murilo "
        "Pereira no Lipodetox (Cacti-Nea, com Altilix); sinergia declarada "
        "pelo autor/fornecedor, não evidência do sistema.",
        "Morosil + Altilix — combinação declarada no caderno do Murilo "
        "Pereira no Lipodetox (com Cacti-Nea); sinergia declarada pelo "
        "autor/fornecedor, não evidência do sistema.",
    ],
}


def main():
    dados = json.loads(CAMINHO.read_text(encoding="utf-8"))
    ativos = dados["ativos"]
    ids = {a["id"] for a in ativos}
    adicionadas = []
    for novo in NOVOS:
        if novo["id"] not in ids:
            ativos.append(novo)
            adicionadas.append(novo["id"])
    sinergias = 0
    por_id = {a["id"]: a for a in ativos}
    for id_, textos in SINERGIAS_EXISTENTES.items():
        atuais = por_id[id_]["ficha"].setdefault("sinergias", [])
        if isinstance(atuais, str):
            atuais = [atuais] if atuais.strip() else []
            por_id[id_]["ficha"]["sinergias"] = atuais
        for texto in textos:
            if texto not in atuais:
                atuais.append(texto)
                sinergias += 1
    dados["meta"]["murilo_formulas_2026_12_30"] = {
        "fonte": FONTE,
        "fichas_novas_marcadas": [n["id"] for n in NOVOS],
        "nota": "Descrição/indicação declaradas pelo autor/fornecedor, "
        "não evidência do sistema; doses não copiadas (dose a conferir). "
        "Wellmune, Exsynutriment e Nutricolin já tinham ficha e foram "
        "ligados sem duplicar; BioSil entrou como ficha própria marcada, "
        "relacionada ao Nutricolin/Exsynutriment/silício orgânico.",
    }
    CAMINHO.write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8",
    )
    print(f"fichas adicionadas: {adicionadas}")
    print(f"sinergias acrescentadas: {sinergias}")
    print(f"total de apresentações: {len(ativos)}")


if __name__ == "__main__":
    main()
