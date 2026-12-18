#!/usr/bin/env python3
"""Importa as fichas completas orais e injetáveis enviadas pela
proprietária em 17/12/2026
(Fichas_completas_-_ativos_orais_e_injet_veis.docx).

Inventário do Word revisado enviado depois no mesmo dia: 1 tabela de
58 linhas, 1 vazia e 57 fichas — as 33 orais magras (incluindo Ácido
ascórbico, Ácido R-Alfa Lipóico e Actrisave, acrescentados pela
proprietária) e 24 injetáveis (todas as 24 que restavam: 23 magras +
Vitamina B6 incompleta). As 54 fichas da primeira versão conferem
idênticas; nada além dos 3 orais foi acrescentado ou alterado.
Peptídeos não vieram (a proprietária avisou que por enquanto não tem).

- `--extrair [docx]`: lê o Word e grava a fonte versionada
  data/fontes/fichas-completas-orais-injetaveis.json;
- sem argumento: aplica a fonte em data/ativos.json, unindo
  informação diferente na ficha única de cada apresentação, sem
  duplicar texto equivalente e sem apagar nada anterior;
- divergência real (dose, meia-vida, categoria, evidência) não é
  resolvida: vira ficha.pendencias + selo conferencia_pendente;
- selo de incompleta só sai onde a ficha realmente completou:
  orais com benefícios/observações/contraindicações/sinergias/
  mecanismo/pesquisas preenchidos e a B6 injetável com mecanismo,
  pesquisas e sinergias. As 23 injetáveis magras vieram no mesmo
  formato já importado na Etapa 6 (referências ainda como
  placeholder "serão adicionadas em breve"), então continuam magras
  até chegarem pesquisas/interações novas;
- idempotente: rodar de novo não duplica conteúdo nem pendências.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data/fontes/fichas-completas-orais-injetaveis.json"
BASE = RAIZ / "data/ativos.json"
DOCX_PADRAO = (Path.home() / "workspace/user/files"
               / "Fichas_completas_-_ativos_orais_e_injet_veis-29ff107d.docx")
SELO = "conferencia_pendente"
DATA_FONTE = "17/12/2026"
NOME_FONTE = "Fichas_completas_-_ativos_orais_e_injet_veis-29ff107d.docx"

# Título no Word -> id da apresentação injetável na base.
MAPA_INJETAVEL = {
    "Vitamina B6": "vitamina-b6--injetavel",
    "DMAE injetável (dimetilaminoetanol)": "dmae",
    "Procaína / Gerovital H3 (histórico)": "procaina-gerovital-h3",
    "Vitamina B2 (Riboflavina)": "vitamina-b2--injetavel",
    "Vitamina B3 (Niacina / Nicotinamida)": "vitamina-b3--injetavel",
    "Vitamina A (Palmitato de Retinol)": "vitamina-a--injetavel",
    "Vitamina E (Tocoferóis)": "vitamina-e--injetavel",
    "Vitamina K2 (Menaquinona-7 / MK-7)": "vitamina-k2-mk-7--injetavel",
    "BCAA injetável (Valina + Leucina + Isoleucina)": "bcaa--injetavel",
    "HMB (Beta-Hidroxi-Beta-Metilbutirato)": "hmb",
    "L-Tirosina": "tirosina--injetavel",
    "L-Fenilalanina": "l-fenilalanina",
    "Baicalina": "baicalina",
    "Curcumina lipossômica": "curcumina-lipossomica",
    "Geranilgeraniol (GGOH)": "geranilgeraniol",
    "Morosil (Citrus sinensis moro)": "morosil--injetavel",
    "NADH": "nadh",
    "PQQ (Pirroloquinolina quinona)": "pqq--injetavel",
    "Timomodulina": "timomodulina",
    "SAMe (S-Adenosilmetionina)": "same",
    "L-Prolina": "l-prolina",
    "Silício Orgânico": "silicio-organico--injetavel",
    "Colina": "colina--injetavel",
    "Metionina": "metionina--injetavel",
}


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
        if "titulo" in item:
            return f"{item.get('titulo', '')} {item.get('ano', '')}".strip()
        return " ".join(str(v) for v in item.values())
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
        if atual and (norm(frase) in norm(atual)
                      or any(semelhante(frase, existente, 0.72)
                             for existente in frases(atual))):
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
        "dose_por_indicacao": [],
        "linha_tempo_resultados": [],
        "frases": {"o_que_e": [], "observacoes": [], "mecanismo": [],
                   "contraindicacoes": []},
        "dose_tipica": "",
        "meia_vida": "",
        "evidencia": "",
        "categoria": "",
        "classificacao": "",
        "referencias_placeholder": False,
        "interacoes_nenhuma_documentada": False,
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
        while j < len(lines) and lines[j] not in (
                "Observações", "Linha do Tempo de Resultados"):
            if lines[j].isdigit() and j + 1 < len(lines):
                ficha["beneficios"].append(lines[j + 1])
                j += 2
            else:
                j += 1
    j = apos("Linha do Tempo de Resultados")
    if j is not None:
        while j + 1 < len(lines) and lines[j] != "Observações":
            ficha["linha_tempo_resultados"].append(
                {"periodo": lines[j], "descricao": lines[j + 1]})
            j += 2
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
            # Injetáveis: contraindicações em caixa alta dentro das observações.
            m3 = re.search(
                r"CONTRAINDICA[ÇC][ÕO]ES\s*:?\s*(.+)", obs, re.S)
            if m3:
                texto = re.split(
                    r"\s+(CAUTELAS|ALERTA|ATEN[ÇC][ÃA]O)\s*:", m3.group(1))[0]
                ficha["frases"]["contraindicacoes"] = frases(texto.strip())
            else:
                # "CONTRAINDICADA na ..." dentro das observações.
                ficha["frases"]["contraindicacoes"] = [
                    f for f in frases(obs) if "contraindicad" in norm(f)]
            # Sinergia citada em frase das observações injetáveis
            # ("Sinérgica com D3 e K2.") vai para o campo próprio.
            if not ficha["sinergias"]:
                ficha["sinergias"] = [
                    f for f in frases(obs)
                    if norm(f).startswith(("sinergica", "sinergico", "sinergia"))]
        ficha["frases"]["observacoes"] = frases(obs)
    for rotulo, campo in (("Classificação", "classificacao"),
                          ("Categoria", "categoria"),
                          ("Nível de Evidência", "evidencia"),
                          ("Meia-vida", "meia_vida")):
        j = apos(rotulo)
        if j is not None and j < len(lines) and lines[j] not in (
                "Classificação", "Categoria", "Nível de Evidência", "Meia-vida",
                "Reconstituição", "Nomes Alternativos", "Dose por Indicação",
                "Mecanismo de Ação", "Dose Típica"):
            ficha[campo] = lines[j]
    j = apos("Dose por Indicação")
    if j is not None:
        while j + 3 < len(lines) and lines[j] != "Mecanismo de Ação":
            item = {"indicacao": lines[j], "dose": lines[j + 1]}
            k = j + 2
            while k < len(lines) and (
                    lines[k].startswith("Frequência:") or lines[k].startswith("Via:")):
                chave = "frequencia" if lines[k].startswith("Frequência:") else "via"
                item[chave] = lines[k].split(":", 1)[1].strip()
                k += 1
            ficha["dose_por_indicacao"].append(item)
            j = k
    j = apos("Mecanismo de Ação")
    if j is not None and j < len(lines):
        ficha["frases"]["mecanismo"] = frases(lines[j])
    j = apos("Dose Típica")
    if j is not None and j < len(lines):
        ficha["dose_tipica"] = lines[j]
        # Dose colada no título da primeira pesquisa
        # ("3gInternational Society of..."): separa os dois.
        colada = re.match(
            r"^(\d+(?:[.,]\d+)?\s*(?:mg|mcg|g|UI|ml))([A-Z].+)$",
            ficha["dose_tipica"])
        if colada and j + 1 < len(lines) and re.fullmatch(r"(19|20)\d\d", lines[j + 1]):
            ficha["dose_tipica"] = colada.group(1)
            lines = lines[:j + 1] + [colada.group(2)] + lines[j + 1:]
        k = j + 1
        while k + 1 < len(lines) and (
                re.fullmatch(r"(19|20)\d\d", lines[k + 1]) or lines[k + 1] == "s/d"):
            ficha["pesquisas"].append(f"{lines[k]} - {lines[k + 1]}")
            k += 2
    # Protocolos mencionados: rótulo oral ou injetável, às vezes colado
    # no placeholder de referências ("Referências serão adicionadas em
    # breve.Protocolos que utilizam este injetável").
    for i, linha in enumerate(lines):
        if "Referências serão adicionadas em breve" in linha:
            ficha["referencias_placeholder"] = True
        if "Protocolos que utilizam este" in linha:
            j = i + 1
            while j < len(lines) and lines[j] != "Interações conhecidas":
                if lines[j].startswith("Nenhum protocolo cadastrado"):
                    j += 1
                    continue
                if j + 2 < len(lines):
                    ficha["protocolos_mencionados"].append({
                        "titulo": lines[j], "objetivo": lines[j + 1],
                        "frequencia_uso": lines[j + 2]})
                    j += 3
                else:
                    break
            break
    if "Interações conhecidas" in lines:
        j = len(lines) - 1 - lines[::-1].index("Interações conhecidas") + 1
        while j < len(lines):
            if lines[j].startswith("Nenhuma interação documentada"):
                ficha["interacoes_nenhuma_documentada"] = True
                j += 1
            elif " + " in lines[j] and j + 1 < len(lines):
                ficha["interacoes"].append(f"{lines[j]} — {lines[j + 1]}")
                j += 2
            else:
                j += 1
    return ficha


def extrair(docx_path: Path) -> None:
    import docx
    from docx.oxml.ns import qn

    doc = docx.Document(str(docx_path))
    if len(doc.tables) != 1:
        raise SystemExit(f"Esperada 1 tabela, encontradas {len(doc.tables)}")
    fichas, vazias = [], 0
    for row in doc.tables[0].rows:
        lines = []
        for p in row._tr.findall(".//" + qn("w:p")):
            texto = re.sub(r"\s+", " ",
                           "".join(t.text or "" for t in p.iter(qn("w:t")))).strip()
            if texto:
                lines.append(texto)
        if not lines:
            vazias += 1
            continue
        titulo = lines[0]
        entrada = parse_ficha(lines, titulo)
        entrada["via"] = "injetavel" if titulo in MAPA_INJETAVEL else "oral"
        fichas.append(entrada)
    orais = [f for f in fichas if f["via"] == "oral"]
    injetaveis = [f for f in fichas if f["via"] == "injetavel"]
    saida = {
        "descricao": (
            f"Fichas completas orais e injetáveis enviadas pela proprietária em "
            f"{DATA_FONTE} ({NOME_FONTE}): {len(orais)} orais (todas as 33 "
            f"magras, incluindo Ácido ascórbico, Ácido R-Alfa Lipóico e "
            f"Actrisave acrescentados na revisão) e {len(injetaveis)} "
            f"injetáveis (todas as 24 que restavam). As 54 fichas da "
            f"primeira versão conferem idênticas. "
            f"Peptídeos não vieram. Aplicada por "
            f"scripts/importar-fichas-completas-orais-injetaveis.py com união "
            f"sem duplicar; divergências reais ficam pendentes."
        ),
        "gerado_por": "scripts/importar-fichas-completas-orais-injetaveis.py --extrair",
        "linhas_vazias_no_word": vazias,
        "fichas": fichas,
    }
    FONTE.write_text(json.dumps(saida, ensure_ascii=False, indent=2) + "\n",
                     encoding="utf-8")
    print(f"{len(fichas)} fichas extraídas ({len(orais)} orais, "
          f"{len(injetaveis)} injetáveis, {vazias} linhas vazias) "
          f"para {FONTE.relative_to(RAIZ)}")


# ------------------------------------------------------------------ aplicação
def dose_equivalente(atual: str, nova: str) -> bool:
    if norm(atual) == norm(nova):
        return True
    a = norm(atual).replace(" do sal", "").replace("bilhao", "blh")
    b = norm(nova).replace(" do sal", "").replace("bilhao", "blh")
    return a == b


def como_lista(valor) -> list:
    if isinstance(valor, list):
        return valor
    if isinstance(valor, str) and valor.strip():
        return [x.strip() for x in valor.split(";") if x.strip()]
    return []


def aplicar() -> None:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    por_id = {a["id"]: a for a in dados["ativos"]}
    oral_por_nome = {norm(a["nome"]): a for a in dados["ativos"] if a["via"] == "oral"}
    relatorio = []

    for entrada in fonte["fichas"]:
        if entrada["via"] == "injetavel":
            ativo = por_id[MAPA_INJETAVEL[entrada["nome_fonte"]]]
        else:
            ativo = oral_por_nome[norm(entrada["nome_fonte"])]
        ficha = ativo.setdefault("ficha", {})
        contagens = {}
        completude_antes = ativo["completude"]

        apelidos, contagens["apelidos"] = unir_lista(
            ativo.get("apelidos", []),
            [a for a in entrada["apelidos"] if norm(a) != norm(ativo["nome"])], 0.95)
        ativo["apelidos"] = apelidos

        for campo in ("beneficios", "pesquisas"):
            ficha[campo], contagens[campo] = unir_lista(
                como_lista(ficha.get(campo)), entrada[campo])
        # Sinergias da ficha: texto das observações + interações "Sinergia:".
        sinergias_novas = list(entrada["sinergias"])
        interacoes_novas = []
        for interacao in entrada["interacoes"]:
            descricao = interacao.split(" — ", 1)[1] if " — " in interacao else ""
            if ativo["via"] == "injetavel" and norm(descricao).startswith("sinergia"):
                sinergias_novas.append(interacao)
            else:
                interacoes_novas.append(interacao)
        if ativo["via"] == "injetavel":
            ficha["sinergias"], contagens["sinergias"] = unir_lista(
                como_lista(ficha.get("sinergias")), sinergias_novas, 0.95)
        else:
            ficha["sinergias"], contagens["sinergias"] = unir_lista(
                como_lista(ficha.get("sinergias")), sinergias_novas, 0.85)

        proprios = ({norm(ativo["nome"])} | {norm(a) for a in ativo["apelidos"]}
                    | {norm(entrada["nome_fonte"])})
        ficha["interacoes"], contagens["interacoes"] = unir_interacoes(
            como_lista(ficha.get("interacoes")), interacoes_novas, proprios)
        if ativo["via"] == "injetavel":
            if ficha["pesquisas"]:
                ficha["referencias_status"] = "reais"
            if ficha["sinergias"] or ficha["interacoes"]:
                ficha["interacoes_status"] = ""

        for campo in ("o_que_e", "observacoes", "mecanismo", "contraindicacoes"):
            ficha[campo], contagens[campo] = unir_frases(
                ficha.get(campo) or "", entrada["frases"][campo])

        # Dose por indicação e linha do tempo (injetáveis).
        if entrada["dose_por_indicacao"]:
            atuais = ficha.get("dose_por_indicacao") or []
            chaves = {(norm(d.get("indicacao", "")), norm(d.get("dose", "")))
                      for d in atuais}
            for dose in entrada["dose_por_indicacao"]:
                chave = (norm(dose["indicacao"]), norm(dose["dose"]))
                if chave not in chaves:
                    atuais.append(dose)
                    chaves.add(chave)
                    contagens["dose_por_indicacao"] = \
                        contagens.get("dose_por_indicacao", 0) + 1
            ficha["dose_por_indicacao"] = atuais
        if entrada["linha_tempo_resultados"]:
            atuais = ficha.get("linha_tempo_resultados") or []
            chaves = {(norm(d.get("periodo", "")), norm(d.get("descricao", "")))
                      for d in atuais}
            for periodo in entrada["linha_tempo_resultados"]:
                chave = (norm(periodo["periodo"]), norm(periodo["descricao"]))
                if chave not in chaves:
                    atuais.append(periodo)
                    chaves.add(chave)
                    contagens["linha_tempo"] = contagens.get("linha_tempo", 0) + 1
            ficha["linha_tempo_resultados"] = atuais

        # Protocolos mencionados. A ficha da B6 veio em formato oral
        # (protocolos em cápsula): não entram como menção injetável.
        if ativo["id"] == "vitamina-b6--injetavel":
            contagens["protocolos_orais_nao_importados"] = \
                len(entrada["protocolos_mencionados"])
        elif ativo["via"] == "injetavel":
            atuais = ativo.get("protocolos_mencionados", [])
            titulos = {norm(p["titulo"]) for p in atuais if isinstance(p, dict)}
            for mencao in entrada["protocolos_mencionados"]:
                if norm(mencao["titulo"]) not in titulos:
                    atuais.append({**mencao, "via": "injetavel"})
                    titulos.add(norm(mencao["titulo"]))
                    contagens["protocolos"] = contagens.get("protocolos", 0) + 1
            ativo["protocolos_mencionados"] = atuais
        else:
            ativo["protocolos_mencionados"], contagens["protocolos"] = unir_lista(
                ativo.get("protocolos_mencionados", []),
                [p["titulo"] for p in entrada["protocolos_mencionados"]], 0.95)

        if not ficha.get("descricao_curta") and entrada["descricao_curta"]:
            ficha["descricao_curta"] = entrada["descricao_curta"]
            contagens["descricao_curta"] = 1

        # Divergências reais: pendência aberta, sem escolher versão.
        pendencias = list(ficha.get("pendencias") or [])
        novas_pendencias = []

        def divergencia(rotulo, nova, atual):
            if nova and atual and not any(f"“{nova}”" in p for p in pendencias):
                novas_pendencias.append(
                    f"{rotulo} diverge nas fichas completas de {DATA_FONTE}: "
                    f"“{nova}” ({NOME_FONTE}); "
                    f"“{atual}” exibido hoje na ficha. "
                    f"Decidir qual versão vale — nenhuma foi escolhida na importação.")

        if entrada["dose_tipica"] and not dose_equivalente(
                ativo["dose_tipica"], entrada["dose_tipica"]):
            divergencia("Dose típica", entrada["dose_tipica"], ativo["dose_tipica"])
        if entrada["meia_vida"] and norm(entrada["meia_vida"]) != norm(ativo["meia_vida"]) \
                and not semelhante(entrada["meia_vida"], ativo["meia_vida"], 0.62):
            divergencia("Meia-vida", entrada["meia_vida"], ativo["meia_vida"])
        if entrada["categoria"] and norm(entrada["categoria"]) != norm(ativo["categoria"]) \
                and not semelhante(entrada["categoria"], ativo["categoria"], 0.8):
            divergencia("Categoria", entrada["categoria"], ativo["categoria"])
        if entrada["evidencia"] and norm(entrada["evidencia"]) != norm(ativo["evidencia"]):
            divergencia("Nível de evidência", entrada["evidencia"], ativo["evidencia"])
        for pendencia in novas_pendencias:
            if pendencia not in pendencias:
                pendencias.append(pendencia)
                contagens["pendencias"] = contagens.get("pendencias", 0) + 1
        if pendencias:
            ficha["pendencias"] = pendencias
            if SELO not in ativo.get("selos", []):
                ativo.setdefault("selos", []).append(SELO)

        # Completude: selo só sai onde realmente completou.
        if ativo["via"] == "oral":
            completa = all(ficha.get(campo) for campo in (
                "beneficios", "observacoes", "contraindicacoes",
                "sinergias", "mecanismo", "pesquisas"))
        elif ativo["id"] == "vitamina-b6--injetavel":
            completa = all(ficha.get(campo) for campo in (
                "mecanismo", "pesquisas", "sinergias"))
        else:
            # Mesmo formato da Etapa 6, referências ainda placeholder:
            # continua magra até chegarem pesquisas/interações novas.
            completa = False
        if completa and completude_antes != "completa":
            ativo["completude"] = "completa"
            ativo["selos"] = [s for s in ativo.get("selos", [])
                              if s not in ("ficha_incompleta", "ficha_magra")]
            contagens["completou"] = 1

        relatorio.append((ativo["via"], ativo["nome"], completude_antes,
                          ativo["completude"], contagens))

    meta = dados.setdefault("meta", {})
    meta["fichas_completas_orais_injetaveis_2026_12_17"] = {
        "fonte": f"{NOME_FONTE} (33 orais magras + 24 injetáveis; revisão "
                 "com Ácido ascórbico, Ácido R-Alfa Lipóico e Actrisave), "
                 "fonte versionada em data/fontes/fichas-completas-orais-injetaveis.json",
        "script": "scripts/importar-fichas-completas-orais-injetaveis.py",
        "fichas_importadas": len(relatorio),
        "nota": "As 33 orais completaram e perderam o selo; B6 injetável completou "
                "(mecanismo/pesquisas/sinergias); 23 injetáveis magras vieram "
                "no mesmo formato da Etapa 6, com referências placeholder, e "
                "continuam magras. Peptídeos não vieram (proprietária avisou "
                "que por enquanto não tem). Divergências reais ficaram pendentes.",
    }
    BASE.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n",
                    encoding="utf-8")
    for via, nome, antes, depois, contagens in relatorio:
        ganhos = {k: v for k, v in contagens.items() if v}
        print(f"{via} {nome}: {antes} -> {depois} {ganhos if ganhos else 'sem acréscimo novo'}")
    completaram = sum(1 for r in relatorio if r[2] != "completa" and r[3] == "completa")
    print(f"Total: {len(relatorio)} fichas importadas, {completaram} deixaram de ser incompletas")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--extrair":
        extrair(Path(sys.argv[2]) if len(sys.argv) > 2 else DOCX_PADRAO)
    else:
        aplicar()
