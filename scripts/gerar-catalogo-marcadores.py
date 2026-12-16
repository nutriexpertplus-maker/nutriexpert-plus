#!/usr/bin/env python3
"""Gera data/catalogo-marcadores.json (Fase A2 — camada de catálogo).

Fonte: estrutura do índice do Manual de Exames Hermes Pardini 2015/2016
(nomes, seções, páginas) + códigos TUSS dos cabeçalhos. Nenhum texto do
manual é copiado: o resumo "o que o exame avalia" é síntese própria,
gerada por padrões do nome do exame e da seção, para revisão da
proprietária em lotes. Faixa funcional fica pendente; referência
laboratorial não é inventada onde o manual não a traz de forma
estruturada.

Uso: python3 scripts/gerar-catalogo-marcadores.py [--check]
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data/fontes-marcadores/catalogo-manual-estrutura.json"
FONTE_TUSS = RAIZ / "data/fontes-marcadores/catalogo-manual-tuss.json"
MARCADORES = RAIZ / "data/marcadores.json"
SAIDA = RAIZ / "data/catalogo-marcadores.json"


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def slug(s: str) -> str:
    return norm(s).replace(" ", "-")[:90].strip("-")


# Exames de rotina mais comuns (sugestão de classificação, revisável).
ROTINA = {
    "hemograma", "glicose", "hemoglobina glicada", "colesterol total",
    "colesterol total e fracoes", "triglicerides", "ureia", "creatinina",
    "acido urico", "tgo", "tgp", "gama gt", "fosfatase alcalina",
    "bilirrubinas", "proteinas totais e fracionadas", "albumina",
    "sodio", "potassio", "calcio", "magnesio", "fosforo", "cloretos",
    "ferro", "ferro cinetica", "ferritina", "vitamina b12", "acido folico",
    "vitamina d", "tsh", "t4 livre", "t3 total", "t3 livre", "t4 total",
    "insulina", "peptideo c", "homocisteina", "pcr", "proteina c reativa",
    "vhs", "urina rotina", "urina tipo i", "eas", "urocultura",
    "parasitologico de fezes", "sangue oculto", "tempo de protrombina",
    "tempo de tromboplastina parcial ativada", "fibrinogenio",
    "amilase", "lipase", "ldh", "desidrogenase latica", "cpk",
    "creatinoquinase", "troponina", "beta hcg", "hcg", "psa",
    "testosterona", "estradiol", "progesterona", "prolactina", "fsh",
    "lh", "cortisol", "dhea", "shbg", "ige total", "zinco", "cobre",
    "selenio", "vitamina c", "vitamina a", "vitamina e", "vitamina k",
    "gasometria", "lactato", "microalbuminuria", "proteinuria",
    "clearance de creatinina", "cistatina c", "apolipoproteina",
    "lipoproteina a", "hiv", "vdrl", "hepatite", "dengue",
}

# Resumos específicos (síntese própria) para exames frequentes.
ESPECIFICOS = [
    ("hemograma", "Avalia as células do sangue: hemácias e hemoglobina (anemia), leucócitos (defesa/infecção) e plaquetas (coagulação)."),
    ("glicose", "Mede a glicose no sangue no momento da coleta; base para avaliar glicemia e diabetes."),
    ("hemoglobina glicada", "Reflete a média da glicose dos últimos 2–3 meses; usado no controle do diabetes."),
    ("colesterol", "Avalia o perfil de gorduras no sangue ligado ao risco cardiovascular."),
    ("triglicer", "Mede os triglicerídeos, gorduras ligadas a risco cardiovascular e metabólico."),
    ("ureia", "Produto do metabolismo de proteínas eliminado pelos rins; ajuda a avaliar função renal e hidratação."),
    ("creatinina", "Marcador principal da função dos rins; base para estimar a filtração renal."),
    ("acido urico", "Produto da quebra de purinas; elevado associa-se a gota e risco metabólico/renal."),
    ("transaminase", "Enzima presente no fígado e outros tecidos; elevação sugere lesão celular, sobretudo hepática."),
    ("gama gt", "Enzima ligada a fígado e vias biliares; sobe com álcool, medicamentos e colestase."),
    ("fosfatase alcalina", "Enzima de fígado, vias biliares e osso; ajuda a investigar colestase e metabolismo ósseo."),
    ("bilirrubina", "Pigmento da quebra da hemoglobina; avalia fígado, vias biliares e hemólise."),
    ("albumina", "Principal proteína do sangue; reflete nutrição, fígado, rins e inflamação."),
    ("proteinas totais", "Soma das proteínas do sangue, incluindo albumina e globulinas; triagem nutricional e inflamatória."),
    ("sodio", "Eletrólito central do equilíbrio de água do corpo."),
    ("potassio", "Eletrólito essencial para coração e músculos; alterações exigem atenção."),
    ("calcio", "Mineral de ossos, músculos e coagulação; regulado por paratireoide e vitamina D."),
    ("magnesio", "Mineral ligado a músculos, nervos e metabolismo energético."),
    ("ferritina", "Reflete os estoques de ferro do corpo e também sobe com inflamação."),
    ("ferro", "Avalia o ferro circulante e seu transporte, no contexto de anemia e estoques."),
    ("vitamina b12", "Vitamina essencial para sangue e sistema nervoso; baixa causa anemia e sintomas neurológicos."),
    ("acido folico", "Folato, vitamina essencial para formação do sangue e do tubo neural."),
    ("vitamina d", "Avalia o estoque de vitamina D, ligada a osso, imunidade e metabolismo do cálcio."),
    ("tsh", "Hormônio da hipófise que comanda a tireoide; principal triagem da função tireoidiana."),
    ("t4 livre", "Hormônio tireoidiano ativo disponível aos tecidos."),
    ("t3", "Hormônio tireoidiano mais ativo; complementa a avaliação da tireoide."),
    ("insulina", "Hormônio que controla a glicose; ajuda a avaliar resistência insulínica."),
    ("homocisteina", "Aminoácido ligado a metilação e risco cardiovascular quando elevado."),
    ("proteina c reativa", "Marcador de inflamação aguda ou crônica."),
    ("velocidade de hemossedimentacao", "Marcador inespecífico de inflamação."),
    ("urina", "Exame da urina que avalia rins, vias urinárias, infecção e perdas de proteína/glicose."),
    ("tempo de protrombina", "Avalia a via de coagulação dependente de vitamina K; base do INR."),
    ("tromboplastina", "Avalia outra via da coagulação sanguínea."),
    ("amilase", "Enzima digestiva; elevação sugere inflamação do pâncreas ou glândulas salivares."),
    ("lipase", "Enzima do pâncreas; marcador de pancreatite."),
    ("troponina", "Proteína do músculo cardíaco; marcador de lesão do coração."),
    ("psa", "Marcador da próstata usado em triagem e acompanhamento."),
    ("testosterona", "Principal hormônio androgênico; avalia função gonadal e eixo hormonal."),
    ("estradiol", "Principal estrogênio; avalia função ovariana e eixo hormonal."),
    ("progesterona", "Hormônio ligado à ovulação e à gestação."),
    ("prolactina", "Hormônio da hipófise ligado à lactação; alterações afetam ciclo e fertilidade."),
    ("cortisol", "Hormônio do estresse produzido pelas adrenais, com ritmo ao longo do dia."),
    ("ige", "Anticorpo ligado a alergias e parasitoses."),
    ("zinco", "Mineral ligado a imunidade, pele e enzimas; avalia estado nutricional."),
    ("gasometria", "Mede gases e equilíbrio ácido-base do sangue."),
    ("lactato", "Produto do metabolismo sem oxigênio; marcador de perfusão e gravidade."),
    ("microalbuminuria", "Detecta pequenas perdas de albumina na urina, sinal precoce de lesão renal."),
    ("calprotectina", "Marcador de inflamação intestinal nas fezes."),
    ("sangue oculto", "Pesquisa sangue não visível nas fezes, triagem de lesões do intestino."),
]


def resumo(nome: str, secao: str) -> tuple[str, str]:
    """Retorna (resumo, nivel) — nivel: especifico | padrao | generico."""
    n = norm(nome)
    for chave, texto in ESPECIFICOS:
        if chave in n:
            return texto, "especifico"
    # Padrões pelo tipo de exame
    if re.search(r"\bpcr\b|reacao em cadeia|biologia molecular|teste molecular|carga viral|genotipagem|sequenciamento|mutac", n):
        return ("Exame molecular que procura material genético (DNA/RNA) do alvo indicado, "
                "para detectar presença, variante ou quantidade."), "padrao"
    if "anticorpo" in n or "anticorpos" in n or re.search(r"\big[agme]\b", n) or "sorologia" in n:
        classe = ""
        if "igm" in n:
            classe = " IgM costuma indicar contato recente."
        elif "igg" in n:
            classe = " IgG costuma indicar contato prévio ou imunidade."
        elif "iga" in n:
            classe = " IgA reflete resposta de mucosas."
        alvo = re.sub(r",?\s*(anticorpos?|igg|igm|iga|ige|totais|pesquisa|dosagem).*$", "", nome, flags=re.I).strip(" ,-")
        return (f"Procura anticorpos contra {alvo or 'o alvo indicado'}, sinal de contato do sistema "
                f"imune com esse agente ou antígeno.{classe}"), "padrao"
    if "antigeno" in n or "antigenos" in n:
        return ("Procura o antígeno indicado, parte do agente ou substância detectável diretamente na amostra."), "padrao"
    if "cultura" in n:
        return ("Cultiva a amostra para identificar microrganismos (bactérias/fungos) e, quando aplicável, testar antibióticos."), "padrao"
    if "antibiograma" in n:
        return ("Testa quais antibióticos funcionam contra a bactéria isolada na cultura."), "padrao"
    if "pesquisa" in n:
        return ("Pesquisa direta do item indicado na amostra, com resultado geralmente presente/ausente."), "padrao"
    if "dosagem" in n or "dosar" in n:
        alvo = re.sub(r",?\s*dosagem.*$", "", nome, flags=re.I).strip(" ,-")
        return (f"Mede a quantidade de {alvo or 'substância indicada'} na amostra, para avaliar seu nível no organismo."), "padrao"
    if "atividade" in n:
        return ("Mede a atividade funcional da substância/enzima indicada, e não só sua quantidade."), "padrao"
    if secao == "Genética humana":
        return ("Exame genético que investiga variantes no gene/região indicada, ligadas a risco, diagnóstico ou resposta a tratamento."), "padrao"
    if secao == "Citogenética":
        return ("Analisa cromossomos das células para detectar alterações de número ou estrutura."), "padrao"
    if secao == "Anatomia patológica/patologia molecular":
        return ("Exame de tecido/células ao microscópio ou por marcadores, para diagnóstico de lesões e tumores."), "padrao"
    if secao == "Toxicologia":
        return ("Mede exposição a substância tóxica/metal indicado, em contexto ocupacional ou ambiental."), "padrao"
    if secao == "Drogas terapêuticas":
        return ("Mede o nível do medicamento no sangue para ajustar dose e evitar toxicidade."), "padrao"
    if secao == "Drogas de abuso":
        return ("Pesquisa a substância indicada, em contexto de triagem toxicológica."), "padrao"
    if secao == "Triagem neonatal":
        return ("Teste do pezinho: triagem precoce de doenças tratáveis no recém-nascido."), "padrao"
    if secao == "Líquido seminal":
        return ("Avalia o sêmen e os espermatozoides no contexto de fertilidade masculina."), "padrao"
    if secao == "Biologia molecular infecciosas":
        return ("Exame molecular que detecta material genético do agente infeccioso indicado."), "padrao"
    return (f"Mede/avalia {nome} na amostra indicada, como apoio ao diagnóstico e acompanhamento "
            f"clínico; interpretação depende do contexto e da referência do laudo."), "generico"


def frequencia(nome: str, secao: str) -> str:
    if secao != "Patologia Clínica":
        return "especializado"
    n = norm(nome)
    return "rotina" if any(r in n for r in ROTINA) else "especializado"


def gerar() -> dict:
    estrutura = json.loads(FONTE.read_text(encoding="utf-8"))
    tuss = json.loads(FONTE_TUSS.read_text(encoding="utf-8"))["tuss_por_nome_normalizado"]
    marcadores = json.loads(MARCADORES.read_text(encoding="utf-8"))["marcadores"]
    por_id = {m["id"]: m for m in marcadores}

    # Ligação catálogo -> marcadores de análise (direta e por painel)
    ligacoes: dict[str, list[str]] = {}
    for item in estrutura["cruzamento_92"]["detalhe"]:
        if item["status_no_manual"] == "sem-entrada-direta":
            continue
        ref = re.sub(r"\s*\(p\.\d+\)\s*$", "", item.get("referencia") or "")
        ref = re.sub(r"^derivada da\s+", "", ref)
        alvo = ref or item["nome"]
        ligacoes.setdefault(norm(alvo), [])
        if item["id"] not in ligacoes[norm(alvo)]:
            ligacoes[norm(alvo)].append(item["id"])
    # nomes/sinônimos dos 92 também ligam
    for m in marcadores:
        for nome in [m["nome"], *m["sinonimos"]]:
            ligacoes.setdefault(norm(nome), [])
            if m["id"] not in ligacoes[norm(nome)]:
                ligacoes[norm(nome)].append(m["id"])
    # Equivalências nome do manual -> marcador de análise (conferidas)
    equivalentes = {
        "tempo de protrombina pt": ["tap", "atividade-da-protrombina", "inr", "padrao-do-dia-tap"],
        "tempo de tromboplastina parcial ativado ptta": ["ptt"],
        "gama glutamiltransferase ggt": ["gama-gt"],
        "transaminase oxalacetica tgo": ["tgo-ast"],
        "transaminase piruvica tgp": ["tgp-alt"],
        "proteinas totais e fracionadas": ["proteinas-totais"],
        "calcio total": ["calcio-soro"],
        "zinco soro e urina": ["zinco"],
        "peroxidase tireoidiana anticorpos anti tpo": ["anti-tpo"],
        "tireoglobulina anticorpos": ["anticorpo-antitireoglobulina"],
        "anticorpo inibidor da ligacao de tsh endogeno trab": ["trab"],
        "cortisol total": ["cortisol-basal"],
        "deidroepiandrosterona sulfato sdhea": ["dhea-s"],
        "dihidrotestosterona dht": ["di-hidrotestosterona-dht"],
        "estradiol 17 beta": ["estradiol"],
        "hormonio foliculo estimulante fsh": ["fsh"],
        "hormonio luteinizante lh": ["lh"],
        "prolactina e macroprolactina": ["prolactina"],
        "shbg globulina ligadora de hormonios sexuais": ["shbg"],
        "testosterona total": ["testosterona"],
        "fator de necrose tumoral": ["fator-de-necrose-tumoral-tnf"],
        "helicobacter pylori anticorpos igg e igm": ["helicobacter-pylori-igg"],
        "indican pesquisa na urina": ["indican-pesquisa"],
    }
    for chave, ids in equivalentes.items():
        ligacoes.setdefault(chave, [])
        for mid in ids:
            if mid in por_id and mid not in ligacoes[chave]:
                ligacoes[chave].append(mid)

    vistos: dict[str, dict] = {}
    for entrada in estrutura["catalogo"]:
        if entrada["tipo_entrada"] != "exame-ou-subexame":
            continue  # subitens de procedimento fora do catálogo
        chave = norm(entrada["nome"])
        if chave in vistos:
            vistos[chave]["paginas_manual"].append(entrada["pagina_impressa"])
            continue
        texto, nivel = resumo(entrada["nome"], entrada["secao"])
        ligados = sorted(set(ligacoes.get(chave, [])))
        vistos[chave] = {
            "id": "cat-" + slug(entrada["nome"]),
            "nome": entrada["nome"],
            "sinonimos": [],
            "grupo": entrada["secao"],
            "frequencia": frequencia(entrada["nome"], entrada["secao"]),
            "codigo_tuss": tuss.get(chave),
            "resumo": texto,
            "resumo_nivel": nivel,
            "referencia_laboratorial": None,
            "referencia_fonte": None,
            "faixa_funcional": None,
            "marcadores_analise_ids": ligados,
            "paginas_manual": [entrada["pagina_impressa"]],
            "pendencias": [
                "Faixa funcional aguardando definição clínica com fonte.",
                "Referência laboratorial a confirmar no laudo do laboratório.",
            ],
        }

    exames = sorted(vistos.values(), key=lambda e: norm(e["nome"]))
    # ids únicos mesmo após truncar slug
    usados: dict[str, int] = {}
    for e in exames:
        base = e["id"]
        usados[base] = usados.get(base, 0) + 1
        if usados[base] > 1:
            e["id"] = f"{base}-{usados[base]}"

    ligados_total = sorted({mid for e in exames for mid in e["marcadores_analise_ids"]})
    return {
        "descricao": (
            "Camada de catálogo do banco de marcadores (Fase A2): exames do Manual de Exames "
            "Hermes Pardini 2015/2016 deduplicados, com resumo em síntese própria do que cada "
            "exame avalia. Sem textos copiados do manual. Faixa funcional pendente em todos; "
            "referência laboratorial a confirmar no laudo. Exame ligado a marcador de análise "
            "aponta para a ficha completa dos 92."
        ),
        "fonte": "Manual de Exames — Hermes Pardini, 1ª edição 2015/2016 (índice e códigos TUSS)",
        "total": len(exames),
        "marcadores_analise_ligados": len(ligados_total),
        "exames": exames,
    }


def main() -> None:
    dados = gerar()
    texto = json.dumps(dados, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        atual = SAIDA.read_text(encoding="utf-8") if SAIDA.exists() else ""
        assert atual == texto, "catalogo-marcadores.json difere do gerado; rode o script sem --check"
        ids = [e["id"] for e in dados["exames"]]
        assert len(ids) == len(set(ids)), "ids duplicados"
        assert all(e["resumo"] for e in dados["exames"]), "exame sem resumo"
        assert all(e["faixa_funcional"] is None for e in dados["exames"])
        print(f"OK: {dados['total']} exames, {dados['marcadores_analise_ligados']} marcadores de análise ligados")
        return
    SAIDA.write_text(texto, encoding="utf-8")
    print(f"Gerado {SAIDA} com {dados['total']} exames")


if __name__ == "__main__":
    main()
