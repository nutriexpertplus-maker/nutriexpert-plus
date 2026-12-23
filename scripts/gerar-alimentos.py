#!/usr/bin/env python3
"""Gera data/alimentos.json a partir das fontes guardadas.

Fontes (versionadas em data/fontes-alimentos/):
- alimentos-ibge-pof.json: tabelas IBGE POF 2008-2009 unidas
  (1.971 itens alimento x preparação, 37 nutrientes/100 g),
  extraídas dos tab01-tab04.xls enviados pela Lucimar.
- materiais-complementares.json: 59 medidas caseiras agregadas
  (mediana medida -> gramas) dos planos-modelo dela; material
  licenciado usado só como agregado, sem copiar planos/textos.

Acrescenta, como sugestão para revisão dela:
- subgrupo de substituição inicial, na ordem usual de montagem do
  plano (carboidratos, leguminosas, proteínas, folhosos, frutas,
  laticínios, gorduras, outros) — folhoso foi só um exemplo dela,
  sem prioridade (correção de 23/12/2026);
- medidas caseiras ligadas por nome quando houver;
- porção inicial declarada de folhosos (1 xícara de folhas ~30 g)
  e frutas (1 unidade/fatia média ~100 g), para ela ajustar.

Rodar de novo regenera o mesmo arquivo (idempotente).
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-alimentos"
SAIDA = RAIZ / "data" / "alimentos.json"


def norm(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto or "")
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", texto.lower()).strip()


FOLHOSOS = [
    "alface", "couve", "espinafre", "rucula", "agriao", "acelga",
    "chicoria", "escarola", "almeirao", "taioba", "bertalha",
    "mostarda", "repolho", "radicchio", "endivia", "salsa", "coentro",
    "cebolinha", "hortela", "manjericao", "folha de", "folhas de",
    "bredo", "caruru", "ora-pro-nobis", "peixinho", "vinagreira",
]
LEGUMINOSAS = [
    "feijao", "lentilha", "grao-de-bico", "grao de bico", "ervilha",
    "soja", "fava", "tremoco", "amendoim", "guandu", "fradinho",
]
CARBOIDRATOS_NOME = [
    "arroz", "milho", "aveia", "trigo", "cevada", "centeio", "quinoa",
    "macarrao", "massa", "pao", "farinha", "fuba", "tapioca", "cuscuz",
    "batata", "mandioca", "aipim", "inhame", "cara ", "batata-doce",
    "batata doce", "polenta", "angu", "pipoca", "biscoito", "bolo",
    "granola", "cereal", "sagu", "canjica",
]
GORDURAS_NOME = [
    "azeite", "oleo", "manteiga", "margarina", "banha", "maionese",
    "creme de leite", "nata", "gordura", "castanha", "nozes", "amendoa",
    "avela", "pistache", "macadamia", "coco", "abacate", "chia",
    "linhaca", "gergelim", "semente de girassol", "semente de abobora",
]
PROTEINAS_NOME = ["tofu", "proteina de soja", "seitan", "ovo", "clara de ovo"]


def subgrupo(item: dict) -> str:
    nome = norm(item["alimento"])
    categoria = item["categoria"]
    if any(p in nome for p in FOLHOSOS) and categoria.startswith("Hortaliças"):
        return "folhosos"
    if categoria == "Frutas":
        return "frutas"
    if categoria == "Laticínios":
        return "laticinios"
    if categoria in ("Carnes e vísceras", "Pescados e frutos do mar",
                     "Aves e ovos", "Carnes industrializadas"):
        return "proteinas"
    if nome.startswith("arroz"):
        return "carboidratos"
    if any(p in nome for p in LEGUMINOSAS):
        return "leguminosas"
    if categoria in ("Óleos e gorduras", "Cocos, castanhas e nozes") or any(
        p in nome for p in GORDURAS_NOME
    ):
        return "gorduras"
    if categoria in ("Farinhas, féculas e massas", "Panificados",
                     "Hortaliças tuberosas") or any(
        p in nome for p in CARBOIDRATOS_NOME
    ):
        return "carboidratos"
    if any(p in nome for p in PROTEINAS_NOME):
        return "proteinas"
    return "outros"


ALIASES_MEDIDA = {
    "arroz cozido": ["arroz"], "arroz integral": ["arroz integral"],
    "feijao": ["feijao"], "leite": ["leite"], "leite desnatado": ["leite desnatado"],
    "pao integral": ["pao integral", "pao de forma integral"],
    "azeite": ["azeite"], "aveia": ["aveia"], "lentilha": ["lentilha"],
    "lentilha cozida": ["lentilha"], "frango desfiado": ["frango"],
    "frango grelhado": ["frango"], "peixe grelhado": ["peixe"],
    "tilapia grelhada": ["tilapia"], "queijo branco": ["queijo"],
    "queijo minas": ["queijo minas"], "cottage": ["cottage"],
    "ricota": ["ricota"], "iogurte": ["iogurte"],
}


def medidas_do_alimento(nome_norm: str, medidas: list[dict]) -> list[dict]:
    ligadas = []
    for medida in medidas:
        alvo = norm(medida["alimento"])
        if alvo in ("agua", "cafe", "cha") and not nome_norm.startswith(alvo):
            continue
        chaves = ALIASES_MEDIDA.get(alvo, [alvo])
        if any(
            re.search(rf"(?<![a-z]){re.escape(chave)}(?![a-z])", nome_norm)
            for chave in chaves
        ):
            ligadas.append({
                "medida": medida["medida"],
                "gramas": medida["gramas_por_medida_mediana"],
                "unidade": medida["unidade"],
                "ocorrencias": medida["ocorrencias"],
                "fonte": "medida agregada dos planos-modelo (mediana)",
            })
    # Uma entrada por medida, a de mais ocorrências.
    por_medida: dict[str, dict] = {}
    for ligada in ligadas:
        atual = por_medida.get(ligada["medida"])
        if atual is None or ligada["ocorrencias"] > atual["ocorrencias"]:
            por_medida[ligada["medida"]] = ligada
    return sorted(por_medida.values(), key=lambda m: m["medida"])


def arredondar(valor):
    if valor is None:
        return None
    return round(float(valor), 3)


def main() -> None:
    ibge = json.loads((FONTES / "alimentos-ibge-pof.json").read_text(encoding="utf-8"))
    materiais = json.loads(
        (FONTES / "materiais-complementares.json").read_text(encoding="utf-8")
    )
    medidas = materiais["medidas_caseiras_agregadas"]

    alimentos = []
    for item in ibge["alimentos"]:
        grupo = subgrupo(item)
        nome_norm = norm(f"{item['alimento']} {item['preparacao']}")
        ligadas = medidas_do_alimento(nome_norm, medidas)
        if grupo == "folhosos" and not ligadas:
            ligadas = [{
                "medida": "xícara (chá) de folhas",
                "gramas": 30,
                "unidade": "g",
                "ocorrencias": 0,
                "fonte": "porção inicial sugerida — ajustar com a profissional",
            }]
        if grupo == "frutas" and not ligadas:
            ligadas = [{
                "medida": "unidade/fatia média",
                "gramas": 100,
                "unidade": "g",
                "ocorrencias": 0,
                "fonte": "porção inicial sugerida — ajustar com a profissional",
            }]
        alimentos.append({
            "id": f"{item['codigo_alimento']}-{item['codigo_preparacao']}",
            "nome": item["alimento"],
            "preparacao": item["preparacao"],
            "categoria": item["categoria"],
            "subgrupo": grupo,
            "nutrientes_100g": {
                chave: arredondar(valor)
                for chave, valor in item["nutrientes"].items()
            },
            "medidas_caseiras": ligadas,
        })

    alimentos.sort(key=lambda a: (norm(a["nome"]), norm(a["preparacao"])))
    saida = {
        "fonte": ibge["fonte"],
        "base": ibge["base"],
        "notas_fonte": ibge.get("notas_fonte", []),
        "nutrientes": ibge["nutrientes"],
        "categorias": ibge["categorias"],
        "subgrupos": [
            {"id": "carboidratos", "rotulo": "Carboidratos", "criterio": "mesmo carboidrato da porção"},
            {"id": "leguminosas", "rotulo": "Leguminosas", "criterio": "mesmo carboidrato da porção"},
            {"id": "proteinas", "rotulo": "Proteínas", "criterio": "mesma proteína da porção"},
            {"id": "folhosos", "rotulo": "Folhosos", "criterio": "mesma porção em gramas (xícara de folhas inicial ~30 g, ajustar)"},
            {"id": "frutas", "rotulo": "Frutas", "criterio": "mesma energia da porção"},
            {"id": "laticinios", "rotulo": "Laticínios", "criterio": "mesma energia da porção"},
            {"id": "gorduras", "rotulo": "Gorduras e oleaginosas", "criterio": "mesma energia da porção"},
            {"id": "outros", "rotulo": "Outros", "criterio": "mesma energia da porção, dentro da mesma categoria"},
        ],
        "total_itens": len(alimentos),
        "total_medidas_agregadas": len(medidas),
        "alimentos": alimentos,
    }
    SAIDA.write_text(
        json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    from collections import Counter
    print("alimentos:", len(alimentos))
    print("subgrupos:", dict(Counter(a["subgrupo"] for a in alimentos)))
    print("com medida caseira:", sum(1 for a in alimentos if a["medidas_caseiras"]))


if __name__ == "__main__":
    main()
