#!/usr/bin/env python3
"""Gera data/marcadores.json (Fase A — banco de marcadores).

Fonte: data/fontes-marcadores/marcadores-estrutura-relatorio.json
(estrutura dos 92 marcadores do relatório anexado pela proprietária;
sem valores pessoais).

Regras honestas:
- A referência impressa no relatório é a faixa "ideal" daquele
  relatório, sem fonte. Ela é guardada como referencia_relatorio,
  marcada "a confirmar", e NÃO vira faixa laboratorial nem funcional.
- Faixa laboratorial só entra onde já existe definição da
  proprietária: Vitamina D 30–100 ng/mL (demonstração do NutriExpert).
- Faixa funcional só entra onde ela já definiu: Vitamina D 50–70
  ng/mL. Todas as outras ficam pendentes, aguardando definição
  clínica com fonte. Nenhuma faixa é inventada aqui.
- Ativos relacionados são sugestões curadas a partir do mapeamento
  da proposta de arquitetura (docs/fase-a-banco-marcadores.md),
  validadas contra data/ativos.json; categorias de protocolos
  relacionadas são validadas contra data/protocolos.json.

Uso:
  python3 scripts/gerar-marcadores.py           # gera data/marcadores.json
  python3 scripts/gerar-marcadores.py --check   # valida sem escrever
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data/fontes-marcadores/marcadores-estrutura-relatorio.json"
SAIDA = RAIZ / "data/marcadores.json"

# Grupos consolidados para navegação (a estrutura original traz
# subgrupos finos demais para filtro). Contagens somam 92.
GRUPO_POR_GRUPO_SUGERIDO = {
    "Hemograma — série vermelha": "Hemograma — série vermelha",
    "Hemograma — série branca": "Hemograma — série branca",
    "Plaquetas e coagulação": "Plaquetas e coagulação",
    "Cardiovascular / lipídios": "Cardiovascular / lipídios",
    "Cardiovascular / metilação": "Cardiovascular / lipídios",
    "Perfil metabólico / glicêmico": "Perfil metabólico / glicêmico",
    "Perfil metabólico": "Perfil metabólico / glicêmico",
    "Hepático": "Hepático",
    "Hepático / ósseo": "Hepático",
    "Proteínas": "Proteínas",
    "Renal": "Renal",
    "Eletrólitos": "Eletrólitos e minerais",
    "Eletrólitos / mineral": "Eletrólitos e minerais",
    "Minerais": "Eletrólitos e minerais",
    "Ferro / anemia": "Ferro / anemia",
    "Vitaminas": "Vitaminas",
    "Tireoide": "Tireoide",
    "Tireoide / autoimune": "Tireoide",
    "Hormônios": "Hormônios",
    "Hormônios / adrenal": "Hormônios",
    "Intestino / inflamação": "Intestino / fungos / imunidade",
    "Intestino": "Intestino / fungos / imunidade",
    "Infeccioso / intestino": "Intestino / fungos / imunidade",
    "Marcador tumoral": "Intestino / fungos / imunidade",
    "Imunidade / alergia": "Intestino / fungos / imunidade",
    "Intestino / fungos": "Intestino / fungos / imunidade",
    "Fungos / imunidade": "Intestino / fungos / imunidade",
    "Inflamação": "Intestino / fungos / imunidade",
    "Intestino / disbiose": "Intestino / fungos / imunidade",
}

ORDEM_GRUPOS = [
    "Hemograma — série vermelha",
    "Hemograma — série branca",
    "Plaquetas e coagulação",
    "Cardiovascular / lipídios",
    "Perfil metabólico / glicêmico",
    "Hepático",
    "Proteínas",
    "Renal",
    "Eletrólitos e minerais",
    "Ferro / anemia",
    "Vitaminas",
    "Tireoide",
    "Hormônios",
    "Intestino / fungos / imunidade",
]

# Sinônimos usuais de laboratório (para busca e, na Fase C, casamento
# com o laudo). Só nomes alternativos consagrados do mesmo exame.
SINONIMOS = {
    "Hemácias": ["Eritrócitos", "Glóbulos vermelhos", "RBC"],
    "Hemoglobina": ["Hb", "HGB"],
    "Hematócrito": ["Ht", "HCT"],
    "VCM (volume corpuscular médio)": ["VCM", "MCV", "Volume corpuscular médio"],
    "HCM (hemoglobina corpuscular média)": ["HCM", "MCH", "Hemoglobina corpuscular média"],
    "CHCM": ["MCHC", "Concentração de hemoglobina corpuscular média"],
    "RDW": ["Amplitude de distribuição dos eritrócitos"],
    "Leucócitos": ["Glóbulos brancos", "WBC"],
    "Bastões": ["Neutrófilos bastonetes", "Bastonetes"],
    "Segmentados": ["Neutrófilos segmentados"],
    "Plaquetas": ["PLT", "Contagem de plaquetas"],
    "TAP (tempo de protrombina)": ["TAP", "TP", "Tempo de protrombina"],
    "Atividade da protrombina": ["Atividade protrombínica"],
    "INR": ["RNI", "Relação normatizada internacional"],
    "Padrão do dia (TAP)": ["Padrão do dia"],
    "PTT (tempo de tromboplastina)": ["PTT", "TTPa", "Tempo de tromboplastina parcial ativada"],
    "Glicose": ["Glicemia", "Glicose de jejum"],
    "Colesterol total": ["Colesterol"],
    "HDL-colesterol": ["HDL", "Colesterol HDL"],
    "Colesterol LDL": ["LDL", "LDL-colesterol"],
    "Colesterol não-HDL": ["Não-HDL"],
    "Triglicerídeos": ["Triglicérides", "TG"],
    "Colesterol VLDL": ["VLDL", "VLDL-colesterol"],
    "Ácido úrico": ["Uricemia"],
    "Ureia (soro)": ["Ureia", "Uréia"],
    "TGO (AST)": ["TGO", "AST", "Transaminase oxalacética", "Aspartato aminotransferase"],
    "TGP (ALT)": ["TGP", "ALT", "Transaminase pirúvica", "Alanina aminotransferase"],
    "Gama GT": ["GGT", "Gama glutamil transferase"],
    "Fosfatase alcalina": ["FA", "ALP"],
    "Relação A/G": ["Relação albumina/globulina"],
    "Sódio": ["Na", "Natremia"],
    "Potássio (sangue)": ["Potássio", "K", "Calemia"],
    "Cálcio (soro)": ["Cálcio", "Calcemia"],
    "Cloretos (soro)": ["Cloretos", "Cloro", "Cl"],
    "Hemoglobina glicada (A1c)": ["Hemoglobina glicada", "HbA1c", "A1c"],
    "Glicose estimada média": ["Glicemia média estimada", "eAG"],
    "Ferro sérico": ["Ferro"],
    "Ferritina sérica": ["Ferritina"],
    "Vitamina B12": ["Cobalamina", "B12"],
    "Vitamina C": ["Ácido ascórbico"],
    "Ácido fólico": ["Folato"],
    "Vitamina D3 25-hidroxi": ["Vitamina D", "25-OH vitamina D", "25-hidroxivitamina D", "Vitamina D 25-hidroxi"],
    "Cortisol basal": ["Cortisol"],
    "TSH ultrassensível": ["TSH"],
    "T4 livre": ["Tiroxina livre", "FT4"],
    "T3 total": ["Triiodotironina total"],
    "TRAb (anticorpo antirreceptor de TSH)": ["TRAb", "Anticorpo antirreceptor de TSH"],
    "Anti-TPO (tireoperoxidase)": ["Anti-TPO", "Anticorpo antiperoxidase"],
    "Anticorpo antitireoglobulina": ["Anti-Tg", "Antitireoglobulina"],
    "FSH (hormônio folículo-estimulante)": ["FSH"],
    "LH (hormônio luteinizante)": ["LH"],
    "Di-hidrotestosterona (DHT)": ["DHT", "Di-hidrotestosterona"],
    "DHEA-S (sulfato de dehidroepiandrosterona)": ["DHEA-S", "Sulfato de dehidroepiandrosterona", "SDHEA"],
    "SHBG": ["Globulina ligadora de hormônios sexuais"],
    "Insulina basal": ["Insulina", "Insulina de jejum"],
    "Peptídeo C": ["Peptídeo C basal"],
    "Homocisteína": ["Hcy"],
    "Calprotectina fecal": ["Calprotectina"],
    "Sangue oculto, pesquisa": ["Pesquisa de sangue oculto", "Sangue oculto nas fezes"],
    "Helicobacter pylori IgG": ["H. pylori IgG", "Anti-H. pylori IgG"],
    "Anticorpos IgA anti-Helicobacter pylori": ["H. pylori IgA", "Anti-H. pylori IgA"],
    "Enolase neuronal específica": ["NSE"],
    "IgE total": ["Imunoglobulina E total"],
    "Fator de necrose tumoral (TNF)": ["TNF", "TNF-alfa"],
    "Indican, pesquisa": ["Pesquisa de indican", "Indican urinário"],
    "Pesquisa de fungos": ["Fungos, pesquisa"],
    "Anticorpos IgM anti-Candida albicans": ["Candida albicans IgM"],
    "Título IgM anti-Candida albicans": ["Candida albicans IgM, título"],
    "Candida albicans IgG, anticorpos anti": ["Candida albicans IgG"],
    "Candida albicans IgA, anticorpos anti": ["Candida albicans IgA"],
}

# Ativos relacionados (sugestão para avaliação da proprietária, nunca
# prescrição automática), curados do mapeamento da proposta. Os
# candidatos automáticos da estrutura que não se sustentam (ex.:
# creatina para creatinina) ficaram de fora.
ATIVOS_RELACIONADOS = {
    "Ferro sérico": ["ferro-bisglicinato", "ferro-quelado"],
    "Ferritina sérica": ["ferro-bisglicinato", "ferro-quelado"],
    "Vitamina B12": ["metilcobalamina", "vitamina-b12"],
    "Ácido fólico": ["metilfolato", "acido-folinico"],
    "Vitamina C": ["vitamina-c"],
    "Vitamina D3 25-hidroxi": ["vitamina-d3", "vitamina-d"],
    "Magnésio": ["magnesio-quelado"],
    "Zinco": ["zinco-quelado"],
    "Homocisteína": ["metilfolato", "metilcobalamina", "piridoxal-5-fosfato"],
    "Colesterol total": ["omega-3", "berberina", "psyllium"],
    "Colesterol LDL": ["omega-3", "berberina", "psyllium"],
    "Triglicerídeos": ["omega-3", "berberina"],
    "Glicose": ["berberina", "picolinato-de-cromo", "acido-alfa-lipoico"],
    "Hemoglobina glicada (A1c)": ["berberina", "picolinato-de-cromo", "acido-alfa-lipoico"],
    "Insulina basal": ["berberina", "inositol", "picolinato-de-cromo"],
    "TGO (AST)": ["cardo-mariano", "silimarina", "n-acetilcisteina"],
    "TGP (ALT)": ["cardo-mariano", "silimarina", "n-acetilcisteina"],
    "Gama GT": ["cardo-mariano", "silimarina", "n-acetilcisteina"],
    "TSH ultrassensível": ["selenio", "zinco-quelado", "iodo", "tirosina"],
    "Cortisol basal": ["ashwagandha", "fosfatidilserina", "magnesio-quelado"],
    "Calprotectina fecal": ["glutamina", "saccharomyces-boulardii", "bifidobacterium-longum"],
    "Pesquisa de fungos": ["saccharomyces-boulardii"],
    "Indican, pesquisa": ["glutamina", "bifidobacterium-longum"],
}

# Categorias temáticas de protocolos que conversam com o grupo
# (mapeamento da proposta; nomes validados contra protocolos.json).
CATEGORIAS_PROTOCOLOS_POR_GRUPO = {
    "Cardiovascular / lipídios": ["Cardiovascular"],
    "Perfil metabólico / glicêmico": ["Saúde Metabólica"],
    "Hepático": ["Detox e Saúde Hepática"],
    "Ferro / anemia": ["Reposição de Nutrientes"],
    "Vitaminas": ["Reposição de Nutrientes"],
    "Intestino / fungos / imunidade": ["Saúde Intestinal", "Cândida", "Imunidade"],
}

IDS_MANUAIS = {
    "VCM (volume corpuscular médio)": "vcm",
    "HCM (hemoglobina corpuscular média)": "hcm",
    "TAP (tempo de protrombina)": "tap",
    "PTT (tempo de tromboplastina)": "ptt",
    "TGO (AST)": "tgo-ast",
    "TGP (ALT)": "tgp-alt",
    "Hemoglobina glicada (A1c)": "hemoglobina-glicada-a1c",
    "FSH (hormônio folículo-estimulante)": "fsh",
    "LH (hormônio luteinizante)": "lh",
    "Di-hidrotestosterona (DHT)": "di-hidrotestosterona-dht",
    "DHEA-S (sulfato de dehidroepiandrosterona)": "dhea-s",
    "TRAb (anticorpo antirreceptor de TSH)": "trab",
    "Anti-TPO (tireoperoxidase)": "anti-tpo",
    "Fator de necrose tumoral (TNF)": "fator-de-necrose-tumoral-tnf",
}


def slug(nome: str) -> str:
    if nome in IDS_MANUAIS:
        return IDS_MANUAIS[nome]
    texto = unicodedata.normalize("NFD", nome)
    texto = "".join(c for c in texto if not unicodedata.combining(c)).lower()
    texto = re.sub(r"[^a-z0-9]+", "-", texto).strip("-")
    return texto


def numero(texto: str) -> float:
    # "5.000" e "200.000" são milhares; "4.0" é decimal.
    if re.fullmatch(r"\d{1,3}(\.\d{3})+", texto):
        return float(texto.replace(".", ""))
    return float(texto.replace(",", "."))


def interpretar_referencia(texto: str) -> dict:
    """Lê a referência impressa sem inventar: faixa, limite ou qualitativo."""
    limpo = texto.strip()
    if limpo in ("Ausente", "Negativo"):
        return {"texto": limpo, "tipo": "qualitativo", "esperado": limpo}
    faixa = re.match(r"^([\d.,]+)\s*-\s*([\d.,]+)\b", limpo)
    if faixa:
        return {
            "texto": limpo,
            "tipo": "faixa",
            "min": numero(faixa.group(1)),
            "max": numero(faixa.group(2)),
        }
    limite = re.match(r"^([<>])\s*([\d.,]+)\b", limpo)
    if limite:
        chave = "max" if limite.group(1) == "<" else "min"
        return {"texto": limpo, "tipo": "limite", chave: numero(limite.group(2))}
    unico = re.match(r"^([\d.,]+)$", limpo)
    if unico:
        return {"texto": limpo, "tipo": "valor_unico", "valor": numero(unico.group(1))}
    return {"texto": limpo, "tipo": "texto"}


def unidade_padrao(marcador: dict) -> tuple[str, str | None]:
    nome = marcador["nome"]
    unidade = marcador["unidade_no_relatorio"].strip()
    if nome == "Plaquetas":
        # O relatório traz a unidade em mil/mm³ e a referência em
        # número absoluto; a unidade padrão fica a da referência.
        return "/mm³", "No relatório a unidade veio em mil/mm³ e a referência em número absoluto; conferir a unidade do laudo ao lançar."
    if unidade == "—":
        return "índice (sem unidade)", None
    if unidade == "qualitativo":
        return "qualitativo", None
    if unidade == "título":
        return "título", None
    if unidade == "mEq/L (ref. em mmol/L)":
        return "mEq/L", "No relatório a referência veio em mmol/L; conferir a unidade do laudo ao lançar."
    return unidade, None


def gerar() -> dict:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    marcadores = []
    for bruto in fonte["marcadores"]:
        nome = bruto["nome"]
        grupo = GRUPO_POR_GRUPO_SUGERIDO[bruto["grupo_sugerido"]]
        unidade, nota_unidade = unidade_padrao(bruto)
        referencia = interpretar_referencia(
            bruto["referencia_ideal_no_relatorio_dralab"]
        )
        capitulo = bruto["capitulo_livro_vol1"]
        fora_do_livro = capitulo.startswith("Fora do sumário")
        registro = {
            "id": slug(nome),
            "nome": nome,
            "sinonimos": SINONIMOS.get(nome, []),
            "grupo": grupo,
            "unidade_padrao": unidade,
            "tipo_resultado": (
                "qualitativo"
                if referencia["tipo"] == "qualitativo"
                else "titulo"
                if unidade == "título"
                else "quantitativo"
            ),
            "referencia_relatorio": {
                **referencia,
                "origem": "Referência impressa no relatório anexado pela proprietária (faixa “ideal” daquele relatório, sem fonte) — a confirmar contra o laudo do laboratório.",
            },
            "faixa_laboratorial": None,
            "faixa_funcional": None,
            "capitulo_livro_vol1": None if fora_do_livro else capitulo,
            "ativos_relacionados": ATIVOS_RELACIONADOS.get(nome, []),
            "categorias_protocolos_relacionadas": CATEGORIAS_PROTOCOLOS_POR_GRUPO.get(
                grupo, []
            ),
            "pendencias": [
                "Faixa funcional aguardando definição clínica com fonte.",
                "Faixa laboratorial a confirmar no laudo do laboratório.",
            ],
        }
        if nota_unidade:
            registro["pendencias"].append(nota_unidade)
        if fora_do_livro:
            registro["pendencias"].append(
                "Fora do sumário do volume 1 do livro de referência; faixa funcional precisa de outra fonte indicada pela proprietária."
            )
        if nome == "Vitamina D3 25-hidroxi":
            registro["faixa_laboratorial"] = {
                "min": 30,
                "max": 100,
                "unidade": "ng/mL",
                "fonte": "Demonstração Vitamina D do NutriExpert (faixa laboratorial 30–100).",
            }
            registro["faixa_funcional"] = {
                "min": 50,
                "max": 70,
                "unidade": "ng/mL",
                "fonte": "Definição da proprietária na demonstração do NutriExpert (faixa funcional 50–70).",
            }
            registro["pendencias"] = [
                "Divergência registrada: o relatório anexado traz “ideal” 60–80 ng/mL, diferente da faixa funcional 50–70 definida pela proprietária — decidir depois, sem escolha nossa."
            ]
        marcadores.append(registro)

    # Direção de quartil (sugestão aguardando revisão dela, aplicada
    # por scripts/aplicar-direcao-quartis.py) é preservada do arquivo
    # atual, para regenerar o banco não apagar a decisão registrada.
    if SAIDA.exists():
        atuais = {
            m["id"]: m
            for m in json.loads(SAIDA.read_text(encoding="utf-8"))["marcadores"]
        }
        for registro in marcadores:
            atual = atuais.get(registro["id"], {})
            for campo in (
                "direcao_quartil",
                "direcao_quartil_status",
                "direcao_quartil_origem",
            ):
                if campo in atual:
                    registro[campo] = atual[campo]

    marcadores.sort(
        key=lambda m: (ORDEM_GRUPOS.index(m["grupo"]), m["nome"].lower())
    )
    return {
        "descricao": "Banco de marcadores laboratoriais do NutriExpert (Fase A). Estrutura dos 92 marcadores do relatório anexado pela proprietária, sem valores pessoais. Faixa funcional só onde ela já definiu (Vitamina D 50–70 ng/mL); as demais aguardam definição clínica com fonte.",
        "total": len(marcadores),
        "marcadores": marcadores,
    }


def validar(dados: dict) -> list[str]:
    erros = []
    marcadores = dados["marcadores"]
    if len(marcadores) != 92:
        erros.append(f"esperados 92 marcadores, encontrados {len(marcadores)}")
    ids = [m["id"] for m in marcadores]
    if len(set(ids)) != len(ids):
        erros.append("ids duplicados")
    com_funcional = [m["id"] for m in marcadores if m["faixa_funcional"]]
    if com_funcional != ["vitamina-d3-25-hidroxi"]:
        erros.append(f"faixa funcional só na Vitamina D; encontrado: {com_funcional}")
    com_laboratorial = [m["id"] for m in marcadores if m["faixa_laboratorial"]]
    if com_laboratorial != ["vitamina-d3-25-hidroxi"]:
        erros.append(f"faixa laboratorial só na Vitamina D; encontrado: {com_laboratorial}")

    ativos = json.loads((RAIZ / "data/ativos.json").read_text(encoding="utf-8"))["ativos"]
    ids_ativos = {a["id"] for a in ativos}
    protocolos = json.loads(
        (RAIZ / "data/protocolos.json").read_text(encoding="utf-8")
    )["protocolos"]
    categorias = {p["categoria"] for p in protocolos}
    for m in marcadores:
        for ativo_id in m["ativos_relacionados"]:
            if ativo_id not in ids_ativos:
                erros.append(f"{m['id']}: ativo relacionado inexistente {ativo_id}")
        for categoria in m["categorias_protocolos_relacionadas"]:
            if categoria not in categorias:
                erros.append(f"{m['id']}: categoria de protocolo inexistente {categoria}")
        if m["grupo"] not in ORDEM_GRUPOS:
            erros.append(f"{m['id']}: grupo fora da ordem conhecida {m['grupo']}")
    return erros


def main() -> int:
    dados = gerar()
    erros = validar(dados)
    if erros:
        for erro in erros:
            print(f"ERRO: {erro}")
        return 1
    texto = json.dumps(dados, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv:
        atual = SAIDA.read_text(encoding="utf-8") if SAIDA.exists() else ""
        if atual != texto:
            print("ERRO: data/marcadores.json difere do gerado; rode sem --check.")
            return 1
        print("OK: 92 marcadores, ids únicos, faixa funcional só na Vitamina D, links válidos, arquivo idêntico ao gerado.")
        return 0
    SAIDA.write_text(texto, encoding="utf-8")
    print(f"Gerado {SAIDA.relative_to(RAIZ)} com {dados['total']} marcadores.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
