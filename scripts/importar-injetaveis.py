#!/usr/bin/env python3
"""Importa os 56 injetáveis (Etapa 6) para data/ativos.json.

Fontes versionadas em data/fontes-injetaveis/:
- injetaveis-word-provisorio.json: transcrição fiel das 56 fichas do
  Word enviado pela proprietária (Injet_veis.docx, 13/12/2026);
- resumos-injetaveis-peptideos-provisorio.json: cards do resumo
  Injetaveis.pdf (usado só para a dose típica da Vitamina B6, ausente
  no Word, marcada como vinda do resumo);
- injetaveis-prints-extraidos.json: conferência Glutationa/Complexo B.

Modelo aprovado: uma substância com apresentações por via. Cada
registro de data/ativos.json é uma apresentação (oral/injetável/
tópico) ligada por substancia_id. Os IDs orais existentes não mudam,
para preservar os links dos 205 protocolos. Substância que já existe
como oral ganha apresentação injetável com id "<oral>--injetavel";
forma/sal diferente vira substância própria ligada por `relacoes`,
sem fusão silenciosa. O script é idempotente: rodar de novo remove as
apresentações injetáveis e reconstrói a partir das fontes.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-injetaveis"


def norm(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto or "")
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texto.lower().strip())


# nome no Word -> (nome de exibição, substância oral existente ou None,
# id próprio quando substância nova, relações, componentes, nota)
# substância oral existente = mesma substância, nova apresentação.
# None = substância própria (nova ou forma/sal diferente do oral).
MAPA = {
    "Vitamina B12 (Cobalamina)": ("Vitamina B12", "vitamina-b12", None,
        ["metilcobalamina"], [],
        "Mesma substância do oral Vitamina B12 (a ficha cita ciano, hidroxo, metil e adenosilcobalamina); Metilcobalamina oral fica como forma relacionada, sem fusão."),
    "Complexo B injetável": ("Complexo B", None, "complexo-b", [],
        ["Vitamina B1 (tiamina)", "Vitamina B6 (piridoxina)", "Vitamina B12 (cianocobalamina)"], ""),
    "Vitamina B1 (Tiamina)": ("Vitamina B1", "vitamina-b1", None, [], [], ""),
    "Vitamina B6 (Piridoxina)": ("Vitamina B6", "vitamina-b6", None, [], [],
        "Ficha do Word sem Mecanismo de Ação e sem Dose Típica: dose típica veio do resumo Injetaveis.pdf, marcada; mecanismo fica não informado."),
    "Ácido Fólico / Folato (Vitamina B9)": ("Ácido fólico (Vitamina B9)", None, "acido-folico",
        ["metilfolato", "acido-folinico"], [],
        "Forma diferente do Metilfolato e do Ácido folínico orais: substância própria, ligada por relação; apelidos dessas formas removidos para não confundir a busca."),
    "Vitamina C (Ácido ascórbico)": ("Vitamina C", "vitamina-c", None,
        ["acido-ascorbico"], [],
        "Mesma substância do oral Vitamina C; Ácido ascórbico oral (registro separado desde a Etapa 1) fica como relacionado, sem fusão."),
    "Vitamina D3 (Colecalciferol) IM": ("Vitamina D3", "vitamina-d3", None,
        ["vitamina-d"], [], "Via IM saiu do nome e virou campo da apresentação; nome original preservado como apelido."),
    "Vitamina K (Fitomenadiona)": ("Vitamina K1 (Fitomenadiona)", None, "vitamina-k1-fitomenadiona",
        ["vitamina-k2-mk-7--injetavel"], [],
        "K1 separada da K2: classificação corrigida para Fitomenadiona (vitamina K1) e apelido de K2 removido; K2 MK-7 tem ficha própria."),
    "Biotina (Vitamina B7)": ("Biotina", "biotina", None, [], [], ""),
    "Magnésio (Sulfato de Magnésio)": ("Magnésio", "magnesio", None, [], [],
        "Apresentação injetável é o sulfato de magnésio; ligada à substância Magnésio oral genérica, sem fundir os sais orais específicos."),
    "Cálcio (Gluconato de Cálcio)": ("Cálcio (gluconato)", None, "calcio-gluconato",
        ["calcio-citrato", "calcio-quelado", "calcio-d-glucarato"], [],
        "Sal diferente dos cálcios orais (citrato, quelado, D-glucarato): substância própria ligada por relação."),
    "Fósforo (Fosfato de potássio / sódio)": ("Fósforo", None, "fosforo", [], [], ""),
    "Zinco (Oligoelemento injetável)": ("Zinco", None, "zinco-injetavel",
        ["zinco-quelado", "zinco-carnosina"], [],
        "Sais injetáveis (sulfato/cloreto) diferentes do Zinco quelado e da Zinco carnosina orais: substância própria ligada por relação."),
    "Selênio (Selenito de sódio)": ("Selênio", "selenio", None,
        ["selenio-quelado", "selenometionina"], [], ""),
    "Cobre (Oligoelemento injetável)": ("Cobre", "cobre", None, [], [], ""),
    "Manganês (Oligoelemento injetável)": ("Manganês", None, "manganes", [], [], ""),
    "Cromo (Oligoelemento injetável)": ("Cromo", None, "cromo-injetavel",
        ["picolinato-de-cromo"], [],
        "Cloreto de cromo injetável, forma diferente do Picolinato de cromo oral: substância própria ligada por relação."),
    "Glutationa reduzida (injetável)": ("Glutationa reduzida", None, "glutationa-reduzida", [], [], ""),
    "Ácido Alfa-Lipoico (injetável)": ("Ácido alfa-lipóico", "acido-alfa-lipoico", None,
        ["acido-r-alfa-lipoico"], [], ""),
    "NAD+ injetável": ("NAD+", None, "nad-mais", ["nadh"], [],
        "Ficha estava fundida na célula do Ácido Alfa-Lipoico no Word; separada na extração."),
    "Coenzima Q10 injetável (ubiquinona/ubiquinol)": ("Coenzima Q10", "coenzima-q10", None, [], [], ""),
    "DMAE injetável (dimetilaminoetanol)": ("DMAE", None, "dmae", [], [], ""),
    "MIC (Metionina + Inositol + Colina)": ("MIC", None, "mic", [],
        ["Metionina", "Inositol", "Colina"], "Ativo composto (blend) com componentes listados."),
    "L-Carnitina injetável": ("L-Carnitina", "l-carnitina", None, [], [], ""),
    "Taurina injetável": ("Taurina", "taurina", None, [], [], ""),
    "Arginina injetável": ("Arginina", "arginina", None, ["l-arginina"], [], ""),
    "Glutamina injetável": ("Glutamina", "glutamina", None, [], [], ""),
    "Glicina injetável": ("Glicina", None, "glicina", [], [], ""),
    "Complexo de aminoácidos (pool injetável)": ("Complexo de aminoácidos", None, "complexo-de-aminoacidos", [],
        ["9 aminoácidos essenciais", "Aminoácidos não essenciais", "Arginina"],
        "Ativo composto (pool) com componentes listados conforme a ficha."),
    "Ácido Deoxicólico (Desoxicolato de sódio)": ("Ácido deoxicólico", None, "acido-deoxicolico", [], [], ""),
    "Procaína / Gerovital H3 (histórico)": ("Procaína / Gerovital H3", None, "procaina-gerovital-h3", [], [], ""),
    "Resveratrol injetável": ("Resveratrol", "resveratrol", None, [], [], ""),
    "Vitamina B2 (Riboflavina)": ("Vitamina B2", "vitamina-b2", None, ["riboflavina"], [], ""),
    "Vitamina B3 (Niacina / Nicotinamida)": ("Vitamina B3", "vitamina-b3", None, [], [],
        "Ficha sem cabeçalho inicial no Word; dados reconstruídos dos Fatos Rápidos, sem perda."),
    "Vitamina B5 (Ácido Pantotênico / Dexpantenol)": ("Vitamina B5", "vitamina-b5", None,
        ["pantotenato-de-calcio"], [], ""),
    "Vitamina A (Palmitato de Retinol)": ("Vitamina A", "vitamina-a", None, [], [], ""),
    "Vitamina E (Tocoferóis)": ("Vitamina E", "vitamina-e", None, [], [], ""),
    "Vitamina K2 (Menaquinona-7 / MK-7)": ("Vitamina K2 MK-7", "vitamina-k2-mk-7", None, [], [],
        "K2 separada da K1 (fitomenadiona), que tem ficha própria."),
    "Ferro injetável (Sacarato / Carboximaltose férrica) EV": ("Ferro (sacarato / carboximaltose férrica)", None, "ferro-injetavel-ev",
        ["ferro-quelado", "ferro-bisglicinato"], [],
        "Ferro parenteral (sacarato/carboximaltose), forma e via muito diferentes dos ferros orais quelados: substância própria ligada por relação. Apelido 'Bisglicinato ferroso' removido por ser a forma oral. Via EV saiu do nome."),
    "NAC (N-Acetilcisteína)": ("N-Acetilcisteína (NAC)", "n-acetilcisteina", None, [], [], ""),
    "BCAA injetável (Valina + Leucina + Isoleucina)": ("BCAA", "bcaa", None,
        ["leucina-valina-isoleucina"], ["Valina", "Leucina", "Isoleucina"],
        "Ativo composto com componentes listados."),
    "HMB (Beta-Hidroxi-Beta-Metilbutirato)": ("HMB", None, "hmb", [], [], ""),
    "L-Tirosina": ("L-Tirosina", "tirosina", None, [], [], ""),
    "L-Fenilalanina": ("L-Fenilalanina", None, "l-fenilalanina", [], [], ""),
    "Baicalina": ("Baicalina", None, "baicalina", [], [], ""),
    "Curcumina lipossômica": ("Curcumina lipossômica", None, "curcumina-lipossomica",
        ["curcumina", "curcuma"], [],
        "Forma lipossômica injetável, diferente da Curcumina e da Cúrcuma orais: substância própria ligada por relação."),
    "Geranilgeraniol (GGOH)": ("Geranilgeraniol", None, "geranilgeraniol", [], [],
        "Linha resíduo 'Voltar para Biblioteca de Ativos' do Word descartada na extração."),
    "Morosil (Citrus sinensis moro)": ("Morosil", "morosil", None, [], [],
        "Injetável marcado para revisão clínica da proprietária (via injetável a confirmar)."),
    "NADH": ("NADH", None, "nadh", ["nad-mais"], [], ""),
    "PQQ (Pirroloquinolina quinona)": ("PQQ", "pqq", None, [], [], ""),
    "Timomodulina": ("Timomodulina", None, "timomodulina", [], [], ""),
    "SAMe (S-Adenosilmetionina)": ("SAMe", None, "same", [], [], ""),
    "L-Prolina": ("L-Prolina", None, "l-prolina", [], [], ""),
    "Silício Orgânico": ("Silício orgânico", "silicio-organico", None,
        ["exsynutriment", "nutricolin"], [],
        "Injetável marcado para revisão clínica da proprietária (via injetável a confirmar)."),
    "Colina": ("Colina", "colina", None, ["citicolina", "fosfatilcolina"], [],
        "Apelido 'Citicolina' removido por ser substância relacionada distinta, ligada por relação."),
    "Metionina": ("Metionina", "metionina", None, [], [], ""),
}

# Apelidos de formas distintas que não devem apontar para esta ficha.
APELIDOS_REMOVER = {
    "Ácido Fólico / Folato (Vitamina B9)": {"acido folinico (leucovorina)", "metilfolato (5-mthf)"},
    "Vitamina K (Fitomenadiona)": {"vitamina k2 (menaquinona)"},
    "Ferro injetável (Sacarato / Carboximaltose férrica) EV": {"bisglicinato ferroso", "ferro"},
    "Colina": {"citicolina"},
}

REVISAO_CLINICA = {"Morosil (Citrus sinensis moro)", "Silício Orgânico"}


def via_normalizada(via_bruta: str) -> tuple[str, str]:
    """Separa via (IV/IM/SC/PO/EV) da observação em texto livre."""
    rotas = []
    for token in re.findall(r"\b(IV|IM|SC|PO|EV)\b", via_bruta or ""):
        if token not in rotas:
            rotas.append(token)
    if "subcut" in norm(via_bruta) and "SC" not in rotas:
        rotas.append("SC")
    via = " / ".join(rotas) if rotas else (via_bruta or "")
    resto = re.sub(r"\b(IV|IM|SC|PO|EV)\b", "", via_bruta or "")
    resto = re.sub(r"[\s/,()+—-]+", " ", resto).strip()
    observacao = via_bruta if resto and norm(via_bruta) != norm(via) else ""
    return via, observacao


def dose_ampola_sem_concentracao(dose: str) -> bool:
    if "ampola" not in norm(dose):
        return False
    # Concentração/dose numérica na própria dose dispensa o selo
    # (ex.: "100 mcg/dia (1 ampola)", "1 ampola (~10 mg/mL)").
    return not re.search(r"\d\s*(mg|mcg|ui|g)\b", norm(dose))


def extrair_contraindicacoes(observacoes: str) -> str:
    m = re.search(r"(CONTRAINDICA[ÇC][ÃA]O|CONTRAINDICA[ÇC][ÕO]ES)\s*:?\s*(.+)", observacoes or "", re.S)
    if not m:
        return ""
    texto = m.group(2).strip()
    # Corta na próxima seção em caixa alta, se houver.
    texto = re.split(r"\s+(CAUTELAS|ALERTA|ATEN[ÇC][ÃA]O)\s*:", texto)[0].strip()
    return texto[:1200]


def main() -> None:
    dados = json.loads((RAIZ / "data" / "ativos.json").read_text(encoding="utf-8"))
    word = json.loads((FONTES / "injetaveis-word-provisorio.json").read_text(encoding="utf-8"))["fichas"]
    resumo = json.loads((FONTES / "resumos-injetaveis-peptideos-provisorio.json").read_text(encoding="utf-8"))["injetaveis"]
    dose_resumo = {r["nome"]: r["dose_tipica"] for r in resumo}

    assert len(word) == 56, f"esperadas 56 fichas, vieram {len(word)}"
    assert set(MAPA) == {f["nome"] for f in word}, "MAPA não cobre exatamente as 56 fichas"

    # Base sem injetáveis (idempotência) + campos de apresentação.
    base = [a for a in dados["ativos"] if a["via"] != "injetavel"]
    for a in base:
        a["substancia_id"] = a["id"]
        a["substancia_nome"] = a["nome"]
        a["selos"] = ["ficha_incompleta"] if a["completude"] != "completa" else []
        a["componentes"] = []
        a["relacoes"] = []
    por_id = {a["id"]: a for a in base}

    injetaveis = []
    for f in word:
        nome_exibicao, oral_id, id_proprio, relacoes, componentes, nota = MAPA[f["nome"]]
        if oral_id:
            assert oral_id in por_id, f"oral {oral_id} não existe"
            registro_id = f"{oral_id}--injetavel"
            substancia_id = oral_id
            substancia_nome = por_id[oral_id]["nome"]
        else:
            registro_id = id_proprio
            substancia_id = id_proprio
            substancia_nome = nome_exibicao

        remover = APELIDOS_REMOVER.get(f["nome"], set())
        apelidos, vistos = [], {norm(nome_exibicao)}
        for apelido in [f["nome"], *f["apelidos"]]:
            chave = norm(apelido)
            if chave and chave not in vistos and chave not in remover:
                vistos.add(chave)
                apelidos.append(apelido)

        doses = []
        for d in f["dose_por_indicacao"]:
            via, via_obs = via_normalizada(d.get("via", ""))
            item = {"indicacao": d["indicacao"], "dose": d["dose"],
                    "frequencia": d.get("frequencia", ""), "via": via}
            if via_obs:
                item["via_observacao"] = via_obs
            if "PO" in via.split(" / "):
                item["observacao"] = ("Via oral (PO) citada na ficha injetável; mantida como "
                                      "observação desta apresentação, sem criar apresentação oral nova.")
            doses.append(item)

        magra = (len(f["dose_por_indicacao"]) == 1
                 and len(f["linha_tempo_resultados"]) == 1
                 and not f["referencias"])
        selos = []
        if f["nome"] == "Vitamina B6 (Piridoxina)":
            completude = "incompleta"
            selos.append("ficha_incompleta")
        elif magra:
            completude = "magra"
            selos.append("ficha_magra")
        else:
            completude = "completa"
        if f["nome"] in REVISAO_CLINICA:
            selos.append("revisao_clinica")
        if any(dose_ampola_sem_concentracao(d["dose"]) for d in doses):
            selos.append("ampola_sem_concentracao")

        dose_tipica = f.get("dose_tipica") or ""
        notas = [nota] if nota else []
        if not dose_tipica and f["nome"] in dose_resumo:
            dose_tipica = dose_resumo[f["nome"]]
            notas.append("Dose típica vinda do resumo Injetaveis.pdf (ausente no Word).")
        if any("PO" in d["via"].split(" / ") for d in doses):
            notas.append("Dose(s) por via oral (PO) citadas na ficha injetável ficam como observação desta apresentação.")
        if "ampola_sem_concentracao" in selos:
            notas.append("Dose em ampola sem concentração informada na ficha: revisar concentração antes de prescrever.")

        classificacao = f["classificacao"]
        if f["nome"] == "Vitamina K (Fitomenadiona)":
            classificacao = "Fitomenadiona (vitamina K1)"

        sinergias, interacoes = [], []
        for i in f["interacoes"]:
            texto = f"{i['par']} — {i['descricao']}"
            (sinergias if norm(i["descricao"]).startswith("sinergia") else interacoes).append(texto)

        injetaveis.append({
            "id": registro_id,
            "nome": nome_exibicao,
            "apelidos": apelidos,
            "via": "injetavel",
            "categoria": f["categoria"],
            "dose_tipica": dose_tipica,
            "evidencia": f["evidencia"],
            "meia_vida": f["meia_vida"],
            "completude": completude,
            "substancia_id": substancia_id,
            "substancia_nome": substancia_nome,
            "selos": selos,
            "componentes": componentes,
            "relacoes": list(relacoes),
            "ficha": {
                "descricao_curta": f["resumo"],
                "o_que_e": f["o_que_e"],
                "beneficios": f["beneficios"],
                "observacoes": f["observacoes"],
                "contraindicacoes": extrair_contraindicacoes(f["observacoes"]),
                "sinergias": sinergias,
                "mecanismo": f.get("mecanismo") or "",
                "pesquisas": [f"{r['titulo']} — {r['fonte']}" for r in f["referencias"]],
                "referencias_status": ("reais" if f["referencias"]
                                       else "Referências ainda não cadastradas nesta ficha."),
                "interacoes": interacoes,
                "interacoes_status": ("" if f["interacoes"]
                                      else "Nenhuma interação documentada na ficha."),
                "reconstituicao": f["reconstituicao"],
                "classificacao": classificacao,
                "dose_por_indicacao": doses,
                "linha_tempo_resultados": f["linha_tempo_resultados"],
                "notas_importacao": notas,
            },
            "protocolos_mencionados": [
                {"titulo": p["titulo"], "objetivo": p["objetivo"],
                 "frequencia_uso": p["frequencia_uso"], "via": "injetavel"}
                for p in f["protocolos_mencionados"]
            ],
        })

    # Relações recíprocas (forma relacionada aponta de volta).
    todos = base + injetaveis
    por_id_todos = {a["id"]: a for a in todos}
    for a in injetaveis:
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
        "Etapa 6 (56 apresentações injetáveis do Word da proprietária). "
        "Cada registro é uma apresentação ligada por substancia_id.")
    dados["meta"]["etapa6_injetaveis"] = {
        "fonte": "Injet_veis.docx (56 fichas) + resumo Injetaveis.pdf (dose da B6); fontes versionadas em data/fontes-injetaveis/",
        "script": "scripts/importar-injetaveis.py",
        "apresentacoes_por_via": contagens,
        "substancias": len({a["substancia_id"] for a in todos}),
        "injetaveis_mesma_substancia_oral": sum(1 for a in injetaveis if a["substancia_id"] != a["id"]),
        "injetaveis_substancia_propria": sum(1 for a in injetaveis if a["substancia_id"] == a["id"]),
        "doses_por_indicacao": sum(len(a["ficha"]["dose_por_indicacao"]) for a in injetaveis),
        "periodos_linha_tempo": sum(len(a["ficha"]["linha_tempo_resultados"]) for a in injetaveis),
        "mencoes_protocolos_injetaveis": sum(len(a["protocolos_mencionados"]) for a in injetaveis),
        "titulos_protocolos_injetaveis": len({p["titulo"] for a in injetaveis for p in a["protocolos_mencionados"]}),
        "fichas_magras": [a["nome"] for a in injetaveis if a["completude"] == "magra"],
        "fichas_incompletas": [a["nome"] for a in injetaveis if a["completude"] == "incompleta"],
        "revisao_clinica": [a["nome"] for a in injetaveis if "revisao_clinica" in a["selos"]],
        "ampola_sem_concentracao": [a["nome"] for a in injetaveis if "ampola_sem_concentracao" in a["selos"]],
        "decisoes_ambiguos": [
            {"ficha": nome, "decisao": MAPA[nome][5]}
            for nome in MAPA if MAPA[nome][5]
        ],
    }
    (RAIZ / "data" / "ativos.json").write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(dados["meta"]["etapa6_injetaveis"], ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
