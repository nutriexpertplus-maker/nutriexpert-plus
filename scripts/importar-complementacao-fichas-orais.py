#!/usr/bin/env python3
"""Importa a complementação de fichas orais enviada pela proprietária
em 17/12/2026 (Partes_das_fichas_incompletas.docx).

O Word traz 56 fichas orais em uma tabela de uma coluna. Elas não são
as 33 fichas orais magras: são fichas já marcadas completas, mas com
partes ausentes na base (sobretudo mecanismo de ação e interações).
Este script:

- `--extrair [docx]`: lê o Word e grava a fonte versionada
  data/fontes/complementacao-fichas-incompletas.json;
- sem argumento: aplica a fonte versionada em data/ativos.json,
  unindo informação diferente sem duplicar texto equivalente;
- divergência real de dose/meia-vida não é resolvida: vira
  ficha.pendencias + selo conferencia_pendente, preservando o valor
  exibido e registrando a versão nova para a proprietária decidir;
- é idempotente: rodar de novo não duplica conteúdo nem pendências.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data/fontes/complementacao-fichas-incompletas.json"
BASE = RAIZ / "data/ativos.json"
DOCX_PADRAO = Path.home() / "workspace/user/files/Partes_das_fichas_incompletas.docx"
SELO = "conferencia_pendente"
MAPA_MANUAL = {"nac": "n-acetilcisteina"}


def norm(s) -> str:
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def tokens(s) -> set:
    return set(norm(s).split())


def semelhante(a: str, b: str, limiar: float = 0.72) -> bool:
    ta, tb = tokens(a), tokens(b)
    if not ta or not tb:
        return norm(a) == norm(b)
    return len(ta & tb) / min(len(ta), len(tb)) >= limiar


def frases(texto: str) -> list[str]:
    texto = re.sub(r"\s+", " ", texto or "").strip()
    if not texto:
        return []
    return [p.strip() for p in re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9(])", texto)
            if len(p.strip()) > 12]


def texto_item(item) -> str:
    if isinstance(item, str):
        return item
    if isinstance(item, dict):
        if "parceiro" in item:
            return f"{item['parceiro']} {item.get('texto', '')}"
        if "ativo" in item:
            return f"{item.get('ativo', '')} — {item.get('descricao', '')}"
        return f"{item.get('titulo', '')} {item.get('ano', '')}".strip()
    return str(item)


def unir_lista(atual: list, novos: list, limiar: float = 0.72) -> tuple[list, int]:
    resultado, adicionados = list(atual), 0
    for novo in novos:
        novo = re.sub(r"\s+", " ", str(novo)).strip()
        if not novo:
            continue
        if any(semelhante(novo, texto_item(item), limiar) for item in resultado):
            continue
        resultado.append(novo)
        adicionados += 1
    return resultado, adicionados


def unir_interacoes(atual: list, novas: list, proprios: set) -> tuple[list, int]:
    """Dedup por par de parceiros; um lado tem de ser esta ficha."""
    def par(texto: str):
        rotulo = texto.split(" — ")[0]
        lados = [norm(l) for l in rotulo.split(" + ") if l.strip()]
        return frozenset(lados) if len(lados) == 2 else None

    pares = {par(texto_item(i)) for i in atual} - {None}
    estruturados = {norm(i["parceiro"]) for i in atual
                    if isinstance(i, dict) and "parceiro" in i}
    resultado, adicionados = list(atual), 0
    for nova in novas:
        nova = re.sub(r"\s+", " ", str(nova)).strip()
        p = par(nova)
        if not nova or p is None or p in pares or not (p & proprios):
            continue
        if p & estruturados:
            continue
        # Sem dedup por semelhança textual aqui: interações diferentes
        # compartilham "Sinergia: X + Vitamina C" e seriam descartadas
        # por engano. O par de parceiros já identifica a interação.
        resultado.append(nova)
        pares.add(p)
        adicionados += 1
    return resultado, adicionados


def unir_frases(texto_atual: str, frases_novas: list) -> tuple[str, int]:
    atual = (texto_atual or "").strip()
    adicionadas = []
    for frase in frases_novas:
        frase = re.sub(r"\s+", " ", str(frase)).strip()
        if len(frase) <= 12:
            continue
        if atual and semelhante(frase, atual, 0.62):
            continue
        if any(semelhante(frase, f, 0.72) for f in adicionadas):
            continue
        adicionadas.append(frase)
    if not adicionadas:
        return atual, 0
    junto = " ".join(adicionadas)
    return (f"{atual} {junto}".strip() if atual else junto), len(adicionadas)


# ------------------------------------------------------------------- extração
def parse_ficha(lines: list[str], titulo: str) -> dict:
    ficha = {
        "nome_fonte": titulo,
        "descricao_curta": "",
        "apelidos": [],
        "beneficios": [],
        "pesquisas": [],
        "interacoes": [],
        "sinergias": [],
        "protocolos_mencionados": [],
        "frases": {"o_que_e": [], "observacoes": [], "mecanismo": [],
                   "contraindicacoes": []},
        "dose_tipica": "",
        "meia_vida": "",
        "evidencia": "",
        "categoria": "",
    }
    if titulo in lines:
        j = lines.index(titulo)
        if j + 1 < len(lines):
            ficha["descricao_curta"] = lines[j + 1]

    def apos(rotulo):
        return lines.index(rotulo) + 1 if rotulo in lines else None

    j = apos("Também conhecido como:")
    if j is not None:
        while j < len(lines) and lines[j] not in (
                "Visão GeralProtocolosPesquisaSinergia", "Visão Geral", "O que é"):
            ficha["apelidos"].append(lines[j])
            j += 1
    j = apos("O que é")
    if j is not None and j < len(lines):
        ficha["frases"]["o_que_e"] = frases(lines[j])
    j = apos("Benefícios Comprovados")
    if j is not None:
        while j < len(lines) and lines[j] != "Observações":
            if lines[j].isdigit() and j + 1 < len(lines):
                ficha["beneficios"].append(lines[j + 1])
                j += 2
            else:
                j += 1
    j = apos("Observações")
    if j is not None and j < len(lines):
        obs = lines[j]
        m = re.split(r"—\s*Contraindicações(?:/cautelas)?:", obs)
        if len(m) > 1:
            obs = m[0]
            m2 = re.split(r"—\s*Sinergias?:", m[1])
            ficha["frases"]["contraindicacoes"] = [
                x.strip() for x in m2[0].split(";") if len(x.strip()) > 12]
            if len(m2) > 1:
                ficha["sinergias"] = [x.strip() for x in m2[1].split(";") if x.strip()]
        else:
            m2 = re.split(r"—\s*Sinergias?:", obs)
            if len(m2) > 1:
                obs = m2[0]
                ficha["sinergias"] = [x.strip() for x in m2[1].split(";") if x.strip()]
        ficha["frases"]["observacoes"] = frases(obs)
    for rotulo, campo in (("Categoria", "categoria"),
                          ("Nível de Evidência", "evidencia"),
                          ("Meia-vida", "meia_vida")):
        j = apos(rotulo)
        if j is not None and j < len(lines):
            ficha[campo] = lines[j]
    j = apos("Mecanismo de Ação")
    if j is not None and j < len(lines):
        ficha["frases"]["mecanismo"] = frases(lines[j])
    j = apos("Dose Típica")
    if j is not None and j < len(lines):
        ficha["dose_tipica"] = lines[j]
        k = j + 1
        while k + 1 < len(lines) and (
                re.fullmatch(r"(19|20)\d\d", lines[k + 1]) or lines[k + 1] == "s/d"):
            ficha["pesquisas"].append(f"{lines[k]} - {lines[k + 1]}")
            k += 2
    j = apos("Protocolos que utilizam este peptídeo")
    if j is not None:
        while j + 2 < len(lines) and lines[j] != "Interações conhecidas":
            ficha["protocolos_mencionados"].append(lines[j])
            j += 3
    if "Interações conhecidas" in lines:
        j = len(lines) - 1 - lines[::-1].index("Interações conhecidas") + 1
        while j + 1 < len(lines):
            if " + " in lines[j]:
                ficha["interacoes"].append(f"{lines[j]} — {lines[j + 1]}")
                j += 2
            else:
                j += 1
    return ficha


def extrair(docx_path: Path) -> None:
    import docx

    doc = docx.Document(str(docx_path))
    if len(doc.tables) != 1:
        raise SystemExit(f"Esperada 1 tabela, encontradas {len(doc.tables)}")
    fichas = []
    for i, row in enumerate(doc.tables[0].rows):
        lines = [re.sub(r"\s+", " ", l).strip()
                 for l in row.cells[0].text.splitlines() if l.strip()]
        # A célula do Zinco quelado começa com rótulos de categoria
        # ("Peptídeo/Mineral/Mineral/Aprovado ANVISA") antes do nome.
        titulo = "Zinco quelado" if i == 1 else lines[0]
        fichas.append(parse_ficha(lines, titulo))
    saida = {
        "descricao": (
            "Complementação de fichas orais enviada pela proprietária em "
            "17/12/2026 (Partes_das_fichas_incompletas.docx): 56 fichas "
            "orais já marcadas completas na base, com partes ausentes "
            "(sobretudo mecanismo e interações). Aplicada por "
            "scripts/importar-complementacao-fichas-orais.py com união "
            "sem duplicar; divergências reais ficam pendentes."
        ),
        "gerado_por": "scripts/importar-complementacao-fichas-orais.py --extrair",
        "fichas": fichas,
    }
    FONTE.write_text(json.dumps(saida, ensure_ascii=False, indent=2) + "\n",
                     encoding="utf-8")
    print(f"{len(fichas)} fichas extraídas para {FONTE.relative_to(RAIZ)}")


# ------------------------------------------------------------------ aplicação
def dose_equivalente(atual: str, nova: str) -> bool:
    if norm(atual) == norm(nova):
        return True
    # "200mg do sal" x "200mg"; "1 bilhão UFC" x "1 BLH UFC"
    a = norm(atual).replace(" do sal", "").replace("bilhao", "blh")
    b = norm(nova).replace(" do sal", "").replace("bilhao", "blh")
    return a == b


def aplicar() -> None:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    por_id = {a["id"]: a for a in dados["ativos"]}
    oral_por_nome = {norm(a["nome"]): a for a in dados["ativos"] if a["via"] == "oral"}
    relatorio = []

    for entrada in fonte["fichas"]:
        chave = norm(entrada["nome_fonte"])
        ativo = por_id[MAPA_MANUAL[chave]] if chave in MAPA_MANUAL else oral_por_nome[chave]
        ficha = ativo.setdefault("ficha", {})
        contagens = {}

        apelidos, contagens["apelidos"] = unir_lista(
            ativo.get("apelidos", []),
            [a for a in entrada["apelidos"] if norm(a) != norm(ativo["nome"])], 0.95)
        ativo["apelidos"] = apelidos

        for campo in ("beneficios", "pesquisas", "sinergias"):
            atual = ficha.get(campo) or []
            if len(atual) == 1 and isinstance(atual[0], str) and ";" in atual[0]:
                atual = [x.strip() for x in atual[0].split(";") if x.strip()]
            ficha[campo], contagens[campo] = unir_lista(
                atual, entrada[campo], 0.85 if campo == "sinergias" else 0.72)

        proprios = {norm(ativo["nome"])} | {norm(a) for a in ativo["apelidos"]}
        ficha["interacoes"], contagens["interacoes"] = unir_interacoes(
            ficha.get("interacoes") or [], entrada["interacoes"], proprios)

        for campo in ("o_que_e", "observacoes", "mecanismo", "contraindicacoes"):
            ficha[campo], contagens[campo] = unir_frases(
                ficha.get(campo) or "", entrada["frases"][campo])

        ativo["protocolos_mencionados"], contagens["protocolos"] = unir_lista(
            ativo.get("protocolos_mencionados", []),
            entrada["protocolos_mencionados"], 0.95)

        if not ficha.get("descricao_curta") and entrada["descricao_curta"]:
            ficha["descricao_curta"] = entrada["descricao_curta"]
            contagens["descricao_curta"] = 1

        # Divergências reais: pendência aberta, sem escolher versão.
        pendencias = list(ficha.get("pendencias") or [])
        novas_pendencias = []
        if entrada["dose_tipica"] and not dose_equivalente(
                ativo["dose_tipica"], entrada["dose_tipica"]) and not any(
                f"“{entrada['dose_tipica']}”" in p for p in pendencias):
            novas_pendencias.append(
                f"Dose típica diverge na complementação de 17/12/2026: "
                f"“{entrada['dose_tipica']}” (Partes_das_fichas_incompletas.docx); "
                f"“{ativo['dose_tipica']}” exibido hoje na ficha. "
                f"Decidir qual versão vale — nenhuma foi escolhida na importação.")
        if entrada["meia_vida"] and norm(entrada["meia_vida"]) != norm(ativo["meia_vida"]) \
                and not semelhante(entrada["meia_vida"], ativo["meia_vida"], 0.62) \
                and not any(f"“{entrada['meia_vida']}”" in p for p in pendencias):
            novas_pendencias.append(
                f"Meia-vida diverge na complementação de 17/12/2026: "
                f"“{entrada['meia_vida']}” (Partes_das_fichas_incompletas.docx); "
                f"“{ativo['meia_vida']}” exibido hoje na ficha. "
                f"Decidir qual versão vale — nenhuma foi escolhida na importação.")
        for pendencia in novas_pendencias:
            if pendencia not in pendencias:
                pendencias.append(pendencia)
                contagens["pendencias"] = contagens.get("pendencias", 0) + 1
        if pendencias:
            ficha["pendencias"] = pendencias
            if SELO not in ativo.get("selos", []):
                ativo.setdefault("selos", []).append(SELO)

        relatorio.append((ativo["nome"], contagens))

    meta = dados.setdefault("meta", {})
    meta["complementacao_fichas_orais_2026_12_17"] = {
        "fonte": "Partes_das_fichas_incompletas.docx (56 fichas orais), "
                 "fonte versionada em data/fontes/complementacao-fichas-incompletas.json",
        "script": "scripts/importar-complementacao-fichas-orais.py",
        "fichas_complementadas": len(relatorio),
        "nota": "Fichas já marcadas completas, com partes ausentes "
                "(mecanismo/interações). Nenhuma das 33 orais magras "
                "veio neste Word; divergências reais ficaram pendentes.",
    }
    BASE.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n",
                    encoding="utf-8")
    for nome, contagens in relatorio:
        ganhos = {k: v for k, v in contagens.items() if v}
        print(f"{nome}: {ganhos if ganhos else 'sem acréscimo novo'}")
    print(f"Total: {len(relatorio)} fichas complementadas")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--extrair":
        extrair(Path(sys.argv[2]) if len(sys.argv) > 2 else DOCX_PADRAO)
    else:
        aplicar()
