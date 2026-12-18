#!/usr/bin/env python3
"""Gera docs/fichas-incompletas-restantes.md e a planilha
docs/fichas-incompletas-restantes.xlsx a partir de data/ativos.json:
toda ficha magra/incompleta, por aba, com o que falta em cada uma,
para a proprietária enviar a complementação. Também resume fichas
marcadas completas mas ainda sem mecanismo/interações/pesquisas.
"""
import json
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = RAIZ / "data/ativos.json"
DOC = RAIZ / "docs/fichas-incompletas-restantes.md"
PLANILHA = RAIZ / "docs/fichas-incompletas-restantes.xlsx"

ROTULO_VIA = {"oral": "Oral", "injetavel": "Injetáveis",
              "peptideo": "Peptídeos", "topico": "Tópico"}
CAMPOS = [
    ("descricao_curta", "descrição curta"),
    ("o_que_e", "o que é"),
    ("beneficios", "benefícios"),
    ("observacoes", "observações"),
    ("contraindicacoes", "contraindicações"),
    ("sinergias", "sinergias"),
    ("mecanismo", "mecanismo de ação"),
    ("pesquisas", "pesquisas/referências"),
    ("interacoes", "interações conhecidas"),
]


def faltas(ativo: dict) -> list[str]:
    ficha = ativo["ficha"]
    falta = [rotulo for campo, rotulo in CAMPOS if not ficha.get(campo)]
    if ativo["via"] in ("injetavel", "peptideo"):
        if not ficha.get("dose_por_indicacao"):
            falta.append("dose por indicação")
        if not ficha.get("linha_tempo_resultados"):
            falta.append("linha do tempo de resultados")
    if not ativo.get("evidencia"):
        falta.append("nível de evidência")
    if not ativo.get("meia_vida"):
        falta.append("meia-vida")
    if "ampola_sem_concentracao" in ativo.get("selos", []):
        falta.append("concentração da ampola")
    if "revisao_clinica" in ativo.get("selos", []):
        falta.append("revisão clínica da via injetável")
    return falta


def main() -> None:
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    ativos = dados["ativos"]
    incompletas = [a for a in ativos if a["completude"] != "completa"]
    contagem = Counter((a["via"], a["completude"]) for a in ativos)

    linhas = [
        "# Fichas incompletas restantes — para enviar complementação",
        "",
        "Gerado por `scripts/gerar-relatorio-fichas-incompletas.py` a partir de",
        "`data/ativos.json`, após a importação das fichas completas de 17/12/2026",
        "e da revisão com os 3 orais acrescentados pela proprietária",
        "(`Fichas_completas_-_ativos_orais_e_injet_veis-29ff107d.docx`: 33",
        "orais e 24 injetáveis; peptídeos não vieram — ela avisou que por",
        "enquanto não tem). Registro em `docs/fichas-completas-orais-injetaveis.md`.",
        "",
        f"**Total ainda magra/incompleta: {len(incompletas)}** — "
        + " · ".join(
            f"{ROTULO_VIA[via]} {sum(n for (v, _), n in contagem.items() if v == via and _ != 'completa')}"
            for via in ROTULO_VIA)
        + ". As 233 orais estão completas; as injetáveis abaixo vieram no "
          "mesmo formato já importado na Etapa 6, com referências ainda "
          "placeholder.",
        "",
    ]
    registros = []
    for via in ROTULO_VIA:
        grupo = [a for a in incompletas if a["via"] == via]
        total_via = sum(1 for a in ativos if a["via"] == via)
        linhas += [f"## {ROTULO_VIA[via]} — {len(grupo)} de {total_via}", ""]
        if not grupo:
            linhas += ["Nenhuma ficha incompleta nesta aba.", ""]
            continue
        linhas += ["| Ativo | Estado | O que falta |", "|---|---|---|"]
        for ativo in grupo:
            falta = faltas(ativo)
            linhas.append(
                f"| {ativo['nome']} | {ativo['completude']} | {', '.join(falta)} |")
            registros.append([ROTULO_VIA[via], ativo["nome"], ativo["id"],
                              ativo["completude"], ", ".join(falta)])
        linhas.append("")

    linhas += [
        "## Fichas marcadas completas, mas ainda sem alguma parte",
        "",
        "Não são as magras/incompletas acima; são lacunas pontuais para",
        "complementar quando houver material:",
        "",
    ]
    for via in ROTULO_VIA:
        completas = [a for a in ativos
                     if a["via"] == via and a["completude"] == "completa"]
        sem_mec = [a["nome"] for a in completas if not a["ficha"].get("mecanismo")]
        sem_int = [a["nome"] for a in completas if not a["ficha"].get("interacoes")]
        sem_pesq = [a["nome"] for a in completas if not a["ficha"].get("pesquisas")]
        linhas += [
            f"### {ROTULO_VIA[via]} ({len(completas)} completas)",
            "",
            f"- Sem mecanismo de ação ({len(sem_mec)}): "
            + (", ".join(sem_mec) if sem_mec else "nenhuma"),
            f"- Sem interações conhecidas ({len(sem_int)}): "
            + (", ".join(sem_int) if sem_int else "nenhuma"),
            f"- Sem pesquisas/referências ({len(sem_pesq)}): "
            + (", ".join(sem_pesq) if sem_pesq else "nenhuma"),
            "",
        ]
    DOC.write_text("\n".join(linhas), encoding="utf-8")

    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    ws = wb.active
    ws.title = "Incompletas restantes"
    cabecalho = ["Aba", "Ativo", "ID", "Estado", "O que falta"]
    ws.append(cabecalho)
    for celula in ws[1]:
        celula.font = Font(bold=True, color="FFFFFF")
        celula.fill = PatternFill("solid", fgColor="1A7A4C")
    for registro in registros:
        ws.append(registro)
    for i, largura in enumerate([14, 34, 34, 14, 90], start=1):
        ws.column_dimensions[get_column_letter(i)].width = largura
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    wb.save(PLANILHA)
    print(f"{len(incompletas)} incompletas -> {DOC.relative_to(RAIZ)} e "
          f"{PLANILHA.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
