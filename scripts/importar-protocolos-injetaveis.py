#!/usr/bin/env python3
"""Importa os 23 protocolos injetáveis (Etapa 8) para data/protocolos.json.

Fontes versionadas em data/fontes-protocolos-injetaveis/:
- protocolos-injetaveis-word-provisorio.json: transcrição fiel das 23
  fichas completas do Word enviado pela proprietária
  (Protocolos_-_injet_veis.docx, 15/12/2026), já conferidas contra o
  resumo em PDF (23/23 títulos; composição de 100 itens = 69 visíveis
  + 31 ocultos dos cards truncados);
- protocolos-injetaveis-resumo-provisorio.json: cards do resumo
  (RESUMO_-_Protocolos_Injetaveis.pdf), usados aqui só como trava de
  conferência de títulos/contagens.

Casamento item -> ficha do ativo: só ligam os 87 itens classificados
na conferência como direto/apelido/variante. Os 13 restantes (blends
sem ficha, formas/variantes a confirmar, alternativa entre duas
fichas e Inositol só oral) entram sem ativo_id e com nota honesta —
nenhuma fusão silenciosa. Divergências (categoria temática "Outros",
dose em ampola sem concentração e casamentos) viram pendências
abertas no próprio protocolo, para a proprietária decidir depois.

Idempotente: rodar de novo remove os protocolos com
categoria_protocolo="injetavel" e reconstrói das fontes, sem tocar
nos 205 protocolos orais nem nos seus IDs/links.
"""
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-protocolos-injetaveis"
CASAMENTOS_LIGADOS = {"direto", "apelido", "variante"}


def norm(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto or "")
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texto.lower().strip())


def slug(texto: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", norm(texto)).strip("-")


def main() -> None:
    caminho = RAIZ / "data" / "protocolos.json"
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    ativos = json.loads((RAIZ / "data" / "ativos.json").read_text(encoding="utf-8"))["ativos"]
    ativo_por_id = {a["id"]: a for a in ativos}

    word = json.loads(
        (FONTES / "protocolos-injetaveis-word-provisorio.json").read_text(encoding="utf-8")
    )["protocolos"]
    resumo = json.loads(
        (FONTES / "protocolos-injetaveis-resumo-provisorio.json").read_text(encoding="utf-8")
    )
    titulos_resumo = {
        p["titulo"] for p in resumo.get("protocolos", resumo if isinstance(resumo, list) else [])
    }

    assert len(word) == 23, f"esperados 23 protocolos, vieram {len(word)}"
    assert len({p['titulo'] for p in word}) == 23, "títulos duplicados no Word"
    if titulos_resumo:
        assert {p["titulo"] for p in word} == titulos_resumo, "Word não cobre exatamente os 23 do resumo"

    # Preserva tudo que não é protocolo injetável (os 205 orais intactos).
    preservados = [
        p for p in dados["protocolos"] if p.get("categoria_protocolo") != "injetavel"
    ]
    assert len(preservados) == 205, f"esperados 205 protocolos preservados, vieram {len(preservados)}"
    ids_preservados = {p["id"] for p in preservados}

    importados = []
    total_itens = total_ligados = total_pendentes = total_ampola = 0
    for fonte in word:
        composicao = []
        pendencias = []
        if fonte["categoria"] == "Outros":
            pendencias.append(
                "Categoria temática está como “Outros” na fonte (16 de 23 protocolos); "
                "manter ou reorganizar aguarda decisão da proprietária."
            )
        nomes_ampola = []
        for item in fonte["composicao"]:
            total_itens += 1
            ligado = item["casamento"] in CASAMENTOS_LIGADOS
            ativo_id = item.get("ativo_id_proposto") if ligado else None
            if ligado:
                assert ativo_id in ativo_por_id, f"ativo ligado inexistente: {ativo_id}"
                assert ativo_por_id[ativo_id]["via"] == "injetavel", (
                    f"item ligado a apresentação não injetável: {item['ativo']} -> {ativo_id}"
                )
                total_ligados += 1
            else:
                total_pendentes += 1
                nota = item.get("nota_casamento", "").strip()
                pendencias.append(
                    f"Casamento a confirmar: {item['ativo']} ({item['casamento']})"
                    + (f" — {nota}" if nota else "")
                    + ". Item sem link até a proprietária decidir."
                )
            if "ampola" in norm(item["dose"]):
                total_ampola += 1
                nomes_ampola.append(item["ativo"])
            composicao.append(
                {
                    "ativo_nome_original": item["ativo"],
                    "ativo_nome": ativo_por_id[ativo_id]["nome"] if ativo_id else item["ativo"],
                    "dose": item["dose"],
                    "ativo_id": ativo_id,
                    "via": item["via"],
                    "frequencia": item["frequencia"],
                    "casamento": item["casamento"],
                    "nota_casamento": item.get("nota_casamento", ""),
                    "pendencia_casamento": not ligado,
                }
            )
        if nomes_ampola:
            pendencias.append(
                f"{len(nomes_ampola)} item(ns) com dose em ampola sem concentração "
                f"informada na fonte: {', '.join(nomes_ampola)}."
            )

        protocolo_id = f"injetavel-{slug(fonte['titulo'])}"
        assert protocolo_id not in ids_preservados, f"ID colide com protocolo existente: {protocolo_id}"
        importados.append(
            {
                "id": protocolo_id,
                "titulo": fonte["titulo"],
                "categoria": fonte["categoria"],
                "categoria_protocolo": "injetavel",
                "forma": "Injetável",
                "objetivo": fonte["objetivo"],
                "taxa_sucesso": fonte["taxa_sucesso"],
                "composicao": composicao,
                "modo_de_uso": "Via e frequência de cada item estão na composição abaixo.",
                "duracao": fonte["duracao"],
                "beneficios": fonte["beneficios"],
                "monitoramento": fonte["monitoramento"],
                "contraindicacoes": fonte["contraindicacoes"],
                "pendencias": pendencias,
            }
        )

    assert total_itens == 100, f"esperados 100 itens, vieram {total_itens}"
    assert total_ligados == 87, f"esperados 87 itens ligados, vieram {total_ligados}"
    assert total_pendentes == 13, f"esperados 13 itens pendentes, vieram {total_pendentes}"
    assert total_ampola == 38, f"esperados 38 itens em ampola, vieram {total_ampola}"
    assert Counter(p["categoria"] for p in importados) == Counter(
        {"Outros": 16, "Recuperação": 3, "Imunidade": 2, "Anti-aging": 1, "Estética": 1}
    )

    dados["protocolos"] = preservados + importados
    meta = dados.setdefault("meta", {})
    meta["protocolos_injetaveis"] = {
        "descricao": "Protocolos injetáveis importados do Word de fichas completas, conferidos contra o resumo em PDF (Etapa 8).",
        "fonte": "Protocolos_-_injet_veis.docx",
        "conferencia_resumo": "RESUMO_-_Protocolos_Injetaveis.pdf",
        "contagens": {
            "protocolos": len(importados),
            "itens_composicao": total_itens,
            "itens_ligados_a_ficha_injetavel": total_ligados,
            "itens_casamento_pendente": total_pendentes,
            "itens_dose_ampola_sem_concentracao": total_ampola,
        },
        "titulos_mencionados_sem_protocolo": [
            "Esteatose Hepática",
            "Reposição para Gestantes",
            "Prevenção Cabelo Branco",
        ],
    }
    caminho.write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(
        f"OK: {len(preservados)} orais preservados + {len(importados)} injetáveis "
        f"({total_itens} itens, {total_ligados} ligados, {total_pendentes} pendentes, "
        f"{total_ampola} em ampola sem concentração)"
    )


if __name__ == "__main__":
    main()
