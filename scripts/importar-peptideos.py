#!/usr/bin/env python3
"""Importa os 65 peptídeos (Etapa 7) para data/ativos.json.

Fontes versionadas em data/fontes-peptideos/:
- peptideos-word-provisorio.json: transcrição fiel das 65 fichas do
  Word enviado pela proprietária (Pept_deos.docx, 15/12/2026; a cópia
  truncada do Cerebrolysin já foi descartada na extração, restando a
  completa);
- resumos-injetaveis-peptideos-provisorio.json: cards do resumo
  Peptideos.pdf (usado só para o selo "1ª linha" do BPC-157).

Modelo aprovado: uma substância com apresentações por via. Cada
registro é uma apresentação ligada por substancia_id; a aba
Peptídeos é via="peptideo" e a categoria da ficha é exibida como
área/objetivo. L-Carnitina, NAD+ e Glutationa já existem na base e
ganham apresentação peptídeo sem duplicar substância; divergências
de dose/evidência entre vias viram pendência aberta na ficha, para
a proprietária decidir depois. Ambíguos viram substância própria
ligada por `relacoes`, sem fusão silenciosa. Idempotente: rodar de
novo remove as apresentações peptídeo e reconstrói das fontes.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-peptideos"


def norm(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto or "")
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texto.lower().strip())


def slug(texto: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", norm(texto)).strip("-")


# Nome no Word -> nome de exibição aportuguesado (original vira apelido).
NOMES = {
    "Retatrutide": "Retatrutida",
    "Cagrilintide": "Cagrilintida",
    "Cerebrolysin": "Cerebrolisina",
    "Glutathione": "Glutationa reduzida",
    "Gonadorelin": "Gonadorrelina",
    "Kisspeptin": "Kisspeptina",
    "L-Carnitine": "L-Carnitina",
    "Mazdutide": "Mazdutida",
    "Oxytocin": "Ocitocina",
    "Sermorelin": "Sermorrelina",
    "Survodutide": "Survodutida",
    "Tesamorelin": "Tesamorrelina",
    "Tesamorelin + Ipamorelin (Blend 10mg)": "Tesamorrelina + Ipamorelina (blend)",
    "Thymosin Alpha-1": "Timosina alfa-1",
    "Ipamorelin": "Ipamorelina",
}

# Já existem na base: apresentação peptídeo da mesma substância.
EXISTENTES = {
    "L-Carnitine": "l-carnitina",
    "NAD+": "nad-mais",
    "Glutathione": "glutationa-reduzida",
}

# Componentes de blends (ativo composto) e relações entre formas
# distintas, sem fusão silenciosa. IDs resolvidos após montar todos.
COMPONENTES = {
    "KLOW": ["GHK-Cu", "KPV", "LL-37", "BPC-157 ou TB-500 (Wolverine)"],
    "Tesamorelin + Ipamorelin (Blend 10mg)": ["Tesamorrelina", "Ipamorelina"],
}
RELACOES = {
    "KLOW": ["ghk-cu", "kpv", "ll-37", "bpc-157", "tb-500"],
    "Tesamorelin + Ipamorelin (Blend 10mg)": ["tesamorrelina", "ipamorelina"],
    "CJC-1295 DAC": ["cjc-1295-sem-dac"],
    "CJC-1295 (sem DAC)": ["cjc-1295-dac"],
    "AOD-9604": ["hgh-fragment-176-191"],
    "HGH Fragment 176-191": ["aod-9604"],
    "P21 (Cerebrolysin Mimético)": ["cerebrolisina"],
    "Cerebrolysin": ["p21-cerebrolysin-mimetico"],
    "HGH 191AA": ["sermorrelina", "tesamorrelina", "cjc-1295-dac", "cjc-1295-sem-dac"],
}
NOTAS = {
    "KLOW": "Blend (ativo composto) de composição variável por fornecedor, conforme a ficha; componentes têm ficha própria e ficam ligados por relação, sem fusão.",
    "Tesamorelin + Ipamorelin (Blend 10mg)": "Blend (ativo composto); Tesamorrelina e Ipamorelina têm ficha própria e ficam ligados por relação, sem fusão.",
    "CJC-1295 DAC": "Forma com DAC, distinta do CJC-1295 sem DAC: fichas separadas ligadas por relação, sem fusão.",
    "CJC-1295 (sem DAC)": "Forma sem DAC, distinta do CJC-1295 DAC: fichas separadas ligadas por relação, sem fusão.",
    "AOD-9604": "Fragmento do GH relacionado ao HGH Fragment 176-191; não fundir sem decisão da proprietária.",
    "HGH Fragment 176-191": "Fragmento do GH relacionado ao AOD-9604; não fundir sem decisão da proprietária.",
    "P21 (Cerebrolysin Mimético)": "Mimético relacionado à Cerebrolisina (mistura original); substâncias próprias ligadas por relação.",
    "Cerebrolysin": "O Word trazia esta ficha duplicada: a primeira cópia truncada foi descartada e vale a cópia completa, que contém tudo da primeira. Relacionada ao P21 (mimético), sem fusão.",
    "HGH 191AA": "Hormônio (GH), distinto dos secretagogos Sermorrelina/Tesamorrelina/CJC-1295: substância própria ligada por relação.",
    "NAD+": "A própria ficha registra que é dinucleotídeo não-peptídico; entra na aba Peptídeos como apresentação da substância NAD+ já existente, como veio no material da proprietária.",
    "L-Carnitine": "Não é peptídeo; entra na aba Peptídeos como apresentação da L-Carnitina já existente, como veio no material da proprietária. Ficha magra, sem evidência/meia-vida nesta fonte.",
}

MAGROS = {"5-Amino-1MQ", "AICAR", "L-Carnitine", "Melanotan-II", "MOTS-c", "SLU-PP-332"}


def dose_vaga(dose: str) -> bool:
    return bool(re.search(r"conforme (protocolos?|composi|dose individual)", norm(dose)))


def linhas(ficha: dict) -> list[str]:
    return [l.strip() for l in ficha["texto_completo"].splitlines() if l.strip()]


def trecho(ls: list[str], inicio: str, fins: list[str]) -> str:
    if inicio not in ls:
        return ""
    i = ls.index(inicio) + 1
    j = len(ls)
    for fim in fins:
        if fim in ls[i:]:
            j = min(j, i + ls[i:].index(fim))
    return " ".join(ls[i:j]).strip()


def beneficios(ls: list[str]) -> list[str]:
    if "Benefícios Comprovados" not in ls:
        return []
    i = ls.index("Benefícios Comprovados") + 1
    fim = ls.index("Linha do Tempo de Resultados") if "Linha do Tempo de Resultados" in ls else ls.index("Observações")
    itens, atual = [], None
    for linha in ls[i:fim]:
        if linha.isdigit():
            if atual:
                itens.append(atual)
            atual = ""
        elif atual is not None:
            atual = f"{atual} {linha}".strip()
    if atual:
        itens.append(atual)
    return itens


def mecanismo(ls: list[str]) -> str:
    for i, linha in enumerate(ls):
        if linha.startswith("Mecanismo de A"):
            fim = ls.index("Dose Típica", i) if "Dose Típica" in ls[i:] else len(ls)
            return " ".join(ls[i + 1:fim]).strip()
    return ""


def pesquisas(ficha: dict, ls: list[str]) -> list[str]:
    """Título — fonte, dos pares após a Dose Típica até os protocolos."""
    if not ficha.get("pesquisas_n"):
        return []
    i = ls.index("Dose Típica") + 2  # pula o texto da dose
    fim = next((k for k in range(i, len(ls))
                if ls[k].startswith("Protocolos que utilizam")), len(ls))
    pares = ls[i:fim]
    return [f"{pares[k]} — {pares[k + 1]}" for k in range(0, len(pares) - 1, 2)]


def contra(observacoes: str) -> str:
    m = re.search(r"CONTRAINDICADO\s*:?\s*(.+)", observacoes or "", re.S)
    if not m:
        return ""
    texto = re.split(r"\s+(PRECAU[ÇC][ÃA]O|CICLO|SINERGIA|NUNCA)\b", m.group(1))[0]
    return texto.strip().rstrip(".")[:1200]


def titulacao(dose: str) -> list[dict]:
    """Etapas da titulação a partir do texto da dose típica da ficha."""
    if "Titulação:" not in dose:
        return []
    corpo = dose.split("Titulação:", 1)[1].strip()
    etapas = []
    for parte in corpo.split("→"):
        parte = parte.strip().rstrip(".")
        m = re.match(r"([\d.,]+\s*(?:mg)?)\s*(?:\(([^)]+)\))?\s*(.*)", parte)
        if not m:
            continue
        dose_etapa = m.group(1).replace(" ", "")
        if not dose_etapa.endswith("mg"):
            dose_etapa += "mg"
        etapa = {"dose": dose_etapa, "periodo": (m.group(2) or "").strip()}
        resto = (m.group(3) or "").strip()
        if resto:
            etapa["periodo"] = f"{etapa['periodo']} {resto}".strip()
        etapas.append(etapa)
    return etapas


def tipo_interacao(descricao: str) -> str:
    d = norm(descricao)
    if d.startswith("sinergia") or "sem interacao" in d or "combinacao fisiologica" in d:
        return "sinergia"
    return "competicao_cuidado"


def main() -> None:
    dados = json.loads((RAIZ / "data" / "ativos.json").read_text(encoding="utf-8"))
    word = json.loads((FONTES / "peptideos-word-provisorio.json").read_text(encoding="utf-8"))["fichas"]
    resumo = json.loads((FONTES / "resumos-injetaveis-peptideos-provisorio.json").read_text(encoding="utf-8"))["peptideos"]
    assert len(word) == 65, f"esperadas 65 fichas, vieram {len(word)}"
    assert {f["nome"] for f in word} == {r["nome"] for r in resumo}, "Word não cobre exatamente os 65 do resumo"
    primeira_linha = {r["nome"] for r in resumo if "1ª linha" in r.get("categoria_bruta", "")}

    base = [a for a in dados["ativos"] if a["via"] != "peptideo"]
    por_id = {a["id"]: a for a in base}
    # Idempotência das relações recíprocas de uma rodada anterior.
    ids_peptideos = {f"{EXISTENTES[n]}--peptideo" for n in EXISTENTES}
    for a in base:
        a["relacoes"] = [r for r in a.get("relacoes", []) if r not in ids_peptideos
                         and not r.endswith("--peptideo")]

    # ID de cada ficha do Word (para parceiros/relações).
    id_por_nome = {}
    for f in word:
        nome = NOMES.get(f["nome"], f["nome"])
        if f["nome"] in EXISTENTES:
            id_por_nome[f["nome"]] = f"{EXISTENTES[f['nome']]}--peptideo"
        elif f["nome"] == "TB-500 (Timosina β4)":
            id_por_nome[f["nome"]] = "tb-500"
        elif f["nome"] == "P21 (Cerebrolysin Mimético)":
            id_por_nome[f["nome"]] = "p21-cerebrolysin-mimetico"
        elif f["nome"] == "Tesamorelin + Ipamorelin (Blend 10mg)":
            id_por_nome[f["nome"]] = "tesamorrelina-ipamorelina-blend"
        else:
            id_por_nome[f["nome"]] = slug(nome)
    assert len(set(id_por_nome.values())) == 65, "IDs de peptídeos duplicados"
    for rid in id_por_nome.values():
        assert rid not in por_id, f"ID já existe na base: {rid}"

    peptideos = []
    for f in word:
        nome = NOMES.get(f["nome"], f["nome"])
        registro_id = id_por_nome[f["nome"]]
        if f["nome"] in EXISTENTES:
            substancia_id = EXISTENTES[f["nome"]]
            substancia_nome = por_id[substancia_id]["nome"]
        else:
            substancia_id, substancia_nome = registro_id, nome

        apelidos, vistos = [], {norm(nome)}
        for apelido in [f["nome"], *f.get("fr_nomes_alternativos", [])]:
            chave = norm(apelido)
            if chave and chave != "—" and chave not in vistos:
                vistos.add(chave)
                apelidos.append(apelido)

        ls = linhas(f)
        observacoes = trecho(ls, "Observações", ["Fatos Rápidos", "Dose Típica"])
        doses = []
        dl = f.get("dose_por_indicacao_linhas") or []
        for k in range(0, len(dl) - 3, 4):
            doses.append({
                "indicacao": dl[k], "dose": dl[k + 1],
                "frequencia": dl[k + 2].replace("Frequência:", "").strip(),
                "via": dl[k + 3].replace("Via:", "").strip(),
                "origem": "Ficha do peptídeo (Word da proprietária)",
            })
        tempo = []
        tl = f.get("linha_tempo_linhas") or []
        for k in range(0, len(tl) - 1, 2):
            tempo.append({"periodo": tl[k], "descricao": tl[k + 1]})

        sinergias, interacoes = [], []
        bloco = [] if f.get("interacoes_nenhuma") else (f.get("interacoes_bloco") or [])
        for k in range(0, len(bloco) - 1, 2):
            rotulo, descricao = bloco[k], bloco[k + 1]
            lados = [l.strip() for l in rotulo.split(" + ")]
            parceiros = [l for l in lados if norm(l) not in {norm(f["nome"]), norm(nome)}]
            parceiro = parceiros[0] if len(parceiros) == 1 else rotulo
            tipo = tipo_interacao(descricao)
            if tipo == "sinergia":
                sinergias.append(f"{rotulo} — {descricao}")
            interacoes.append({
                "parceiro": parceiro,
                "parceiro_id": id_por_nome.get(parceiro),
                "tipo": tipo,
                "texto": descricao,
            })
            if interacoes[-1]["parceiro_id"] is None:
                del interacoes[-1]["parceiro_id"]

        mencoes = []
        if not f.get("protocolos_nenhum"):
            pb = f.get("protocolos_bloco") or []
            for k in range(0, len(pb) - 2, 3):
                mencoes.append({"titulo": pb[k], "objetivo": pb[k + 1],
                                "frequencia_uso": pb[k + 2], "via": "peptideo"})

        magra = f["nome"] in MAGROS
        selos = []
        if magra:
            selos.append("ficha_incompleta")
        if dose_vaga(f["dose_tipica_word"]):
            selos.append("dose_vaga")
        if f["nome"] in primeira_linha:
            selos.append("primeira_linha")

        notas = [NOTAS[f["nome"]]] if f["nome"] in NOTAS else []
        if "dose_vaga" in selos:
            notas.append("Dose vaga na ficha (\"conforme protocolos/fabricante\"): conferir a dose antes de prescrever.")
        if "primeira_linha" in selos:
            notas.append("Selo \"1ª linha\" vindo do resumo Peptideos.pdf (categoria \"Recuperação 1ª linha\"); não consta no Word.")
        if f.get("linha_voltar"):
            notas.append("Linha resíduo 'Voltar para Biblioteca de Ativos' do Word descartada na importação.")

        pendencias = []
        if f["nome"] in EXISTENTES:
            existente = por_id[EXISTENTES[f["nome"]]]
            ev_pep = f["evidencia_cabecalho"]
            if norm(ev_pep) != norm(existente["evidencia"]):
                pendencias.append(
                    f"Evidência diverge entre vias: “{ev_pep}” (ficha de peptídeos, exibido nesta apresentação); "
                    f"“{existente['evidencia']}” (apresentação {existente['via']} já na base). "
                    "Decidir qual versão vale — nenhuma foi escolhida na importação.")
            pendencias.append(
                f"Dose típica diverge entre vias: “{f['dose_tipica_word']}” (ficha de peptídeos, exibido nesta apresentação); "
                f"“{existente['dose_tipica']}” (apresentação {existente['via']} já na base). "
                "Decidir qual versão vale — nenhuma foi escolhida na importação.")
            selos.append("conferencia_pendente")

        evid = f["evidencia_cabecalho"]
        meia = (f.get("fr_meia_vida") or [""])[0]
        peptideos.append({
            "id": registro_id,
            "nome": nome,
            "apelidos": apelidos,
            "via": "peptideo",
            "categoria": f["categoria"],
            "dose_tipica": f["dose_tipica_word"],
            "evidencia": "" if evid == "—" else evid,
            "meia_vida": "" if meia == "—" else meia,
            "completude": "incompleta" if magra else "completa",
            "substancia_id": substancia_id,
            "substancia_nome": substancia_nome,
            "selos": selos,
            "componentes": COMPONENTES.get(f["nome"], []),
            "relacoes": list(RELACOES.get(f["nome"], [])),
            "ficha": {
                "descricao_curta": f.get("descricao_curta", ""),
                "o_que_e": trecho(ls, "O que é", ["Benefícios Comprovados", "Observações"]),
                "beneficios": beneficios(ls),
                "observacoes": observacoes,
                "contraindicacoes": contra(observacoes),
                "sinergias": sinergias,
                "mecanismo": mecanismo(ls),
                "pesquisas": pesquisas(f, ls),
                "referencias_status": ("reais" if f.get("pesquisas_n")
                                       else "Referências ainda não cadastradas nesta ficha."),
                "interacoes": interacoes,
                "interacoes_status": ("" if interacoes
                                      else "Nenhuma interação documentada na ficha."),
                "reconstituicao": "" if (f.get("fr_reconstituicao") or [""])[0] == "—"
                                  else (f.get("fr_reconstituicao") or [""])[0],
                "classificacao": "" if (f.get("fr_classificacao") or [""])[0] == "—"
                                 else (f.get("fr_classificacao") or [""])[0],
                "dose_por_indicacao": doses,
                "linha_tempo_resultados": tempo,
                "tabela_titulacao": titulacao(f["dose_tipica_word"]),
                "pendencias": pendencias,
                "notas_importacao": notas,
            },
            "protocolos_mencionados": mencoes,
        })

    todos = base + peptideos
    por_id_todos = {a["id"]: a for a in todos}
    for a in peptideos:
        for alvo_id in list(a["relacoes"]):
            alvo = por_id_todos.get(alvo_id)
            assert alvo, f"relação inexistente: {a['id']} -> {alvo_id}"
            if a["id"] not in alvo["relacoes"]:
                alvo["relacoes"].append(a["id"])

    contagens = {}
    for a in todos:
        contagens[a["via"]] = contagens.get(a["via"], 0) + 1
    dados["ativos"] = todos
    dados["meta"]["descricao"] = (
        "Base NutriExpert: Etapa 1 (236 substâncias orais/tópicas fundidas) + "
        "Etapa 6 (56 apresentações injetáveis) + Etapa 7 (65 apresentações "
        "de peptídeos), dos Words da proprietária. Cada registro é uma "
        "apresentação ligada por substancia_id.")
    dados["meta"]["etapa7_peptideos"] = {
        "fonte": "Pept_deos.docx (65 fichas; Cerebrolysin duplicada, cópia truncada descartada) + resumo Peptideos.pdf (selo 1ª linha do BPC-157); fontes versionadas em data/fontes-peptideos/",
        "script": "scripts/importar-peptideos.py",
        "apresentacoes_por_via": contagens,
        "substancias": len({a["substancia_id"] for a in todos}),
        "peptideos_mesma_substancia_existente": [a["nome"] for a in peptideos if a["substancia_id"] != a["id"]],
        "peptideos_substancia_propria": sum(1 for a in peptideos if a["substancia_id"] == a["id"]),
        "doses_por_indicacao": sum(len(a["ficha"]["dose_por_indicacao"]) for a in peptideos),
        "periodos_linha_tempo": sum(len(a["ficha"]["linha_tempo_resultados"]) for a in peptideos),
        "mencoes_protocolos_peptideos": sum(len(a["protocolos_mencionados"]) for a in peptideos),
        "titulos_protocolos_peptideos": len({p["titulo"] for a in peptideos for p in a["protocolos_mencionados"]}),
        "interacoes": sum(len(a["ficha"]["interacoes"]) for a in peptideos),
        "fichas_magras_incompletas": [a["nome"] for a in peptideos if a["completude"] == "incompleta"],
        "doses_vagas": [a["nome"] for a in peptideos if "dose_vaga" in a["selos"]],
        "primeira_linha": [a["nome"] for a in peptideos if "primeira_linha" in a["selos"]],
        "pendencias_entre_vias": [a["nome"] for a in peptideos if a["ficha"]["pendencias"]],
        "decisoes_ambiguos": [
            {"ficha": nome, "decisao": NOTAS[nome]} for nome in NOTAS
        ],
    }
    (RAIZ / "data" / "ativos.json").write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(dados["meta"]["etapa7_peptideos"], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
