#!/usr/bin/env python3
"""Importa os 18 protocolos de peptídeos (Etapa 9) para data/protocolos.json.

Fontes versionadas em data/fontes-protocolos-peptideos/:
- protocolos-peptideos-word-provisorio.json: transcrição fiel das 18
  fichas do Word enviado pela proprietária
  (Protocolos_-_Pept_deos.docx, 15/12/2026), conferidas contra o
  resumo em PDF (18/18 títulos, categorias, objetivos e durações);
- protocolos-peptideos-resumo-provisorio.json: cards do resumo
  (RESUMO_-_Protocolos_Peptideos.pdf), usados aqui só como trava de
  conferência. Os cards do resumo NÃO trazem composição.

Diferença para a Etapa 8: a seção "Ativos e Dosagens" das fichas traz
só os nomes dos ativos — sem dose, via ou frequência por item. Nada é
inventado: cada item entra com dose "Não informada na ficha" e a
pendência fica visível no protocolo, para a proprietária decidir/
completar depois. Os 38 itens casam com a apresentação peptídeo
existente (34 pelo nome, 4 por apelido em inglês: Ipamorelin ×3 e
Thymosin Alpha-1), exatamente as 38 menções já registradas nas fichas
dos peptídeos — nenhuma menção sobra sem protocolo.

Idempotente: rodar de novo remove os protocolos com
categoria_protocolo="peptideo" e reconstrói das fontes, sem tocar nos
205 orais nem nos 23 injetáveis nem nos seus IDs/links.
"""
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-protocolos-peptideos"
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
        (FONTES / "protocolos-peptideos-word-provisorio.json").read_text(encoding="utf-8")
    )["protocolos"]
    resumo = json.loads(
        (FONTES / "protocolos-peptideos-resumo-provisorio.json").read_text(encoding="utf-8")
    )["protocolos"]

    assert len(word) == 18, f"esperados 18 protocolos, vieram {len(word)}"
    assert len(resumo) == 18, f"esperados 18 cards no resumo, vieram {len(resumo)}"
    assert len({p["titulo"] for p in word}) == 18, "títulos duplicados no Word"
    assert {p["titulo"] for p in word} == {p["titulo"] for p in resumo}, (
        "Word não cobre exatamente os 18 do resumo"
    )
    resumo_por_titulo = {p["titulo"]: p for p in resumo}
    for fonte in word:
        card = resumo_por_titulo[fonte["titulo"]]
        assert norm(fonte["categoria"]) == norm(card["categoria_resumo"]), fonte["titulo"]
        assert norm(fonte["objetivo"]) == norm(card["objetivo"]), fonte["titulo"]
        assert norm(fonte["duracao"]) == norm(card["duracao_resumo"]), fonte["titulo"]

    # Preserva tudo que não é protocolo de peptídeo (orais + injetáveis intactos).
    preservados = [
        p for p in dados["protocolos"] if p.get("categoria_protocolo") != "peptideo"
    ]
    assert Counter(p.get("categoria_protocolo", "oral") for p in preservados) == Counter(
        {"oral": 205, "injetavel": 23}
    ), "protocolos preservados diferentes de 205 orais + 23 injetáveis"
    ids_preservados = {p["id"] for p in preservados}

    importados = []
    total_itens = total_ligados = 0
    for fonte in word:
        composicao = []
        pendencias = [
            "A ficha do protocolo lista os ativos sem dose, via nem frequência "
            "por item (o resumo também não traz composição); completar aguarda "
            "material/decisão da proprietária — nenhuma dose foi inventada."
        ]
        if fonte["categoria"] == "Outros":
            pendencias.append(
                "Categoria temática está como “Outros” na fonte (2 de 18 protocolos); "
                "manter ou reorganizar aguarda decisão da proprietária."
            )
        for item in fonte["composicao"]:
            total_itens += 1
            ligado = item["casamento"] in CASAMENTOS_LIGADOS
            ativo_id = item.get("ativo_id_proposto") if ligado else None
            if ligado:
                assert ativo_id in ativo_por_id, f"ativo ligado inexistente: {ativo_id}"
                assert ativo_por_id[ativo_id]["via"] == "peptideo", (
                    f"item ligado a apresentação não peptídeo: {item['ativo']} -> {ativo_id}"
                )
                total_ligados += 1
            composicao.append(
                {
                    "ativo_nome_original": item["ativo"],
                    "ativo_nome": ativo_por_id[ativo_id]["nome"] if ativo_id else item["ativo"],
                    "dose": item["dose"] or "Não informada na ficha",
                    "ativo_id": ativo_id,
                    "via": item["via"],
                    "frequencia": item["frequencia"],
                    "casamento": item["casamento"],
                    "nota_casamento": item.get("nota_casamento", ""),
                    "pendencia_casamento": not ligado,
                }
            )

        protocolo_id = f"peptideo-{slug(fonte['titulo'])}"
        assert protocolo_id not in ids_preservados, f"ID colide com protocolo existente: {protocolo_id}"
        importados.append(
            {
                "id": protocolo_id,
                "titulo": fonte["titulo"],
                "categoria": fonte["categoria"],
                "categoria_protocolo": "peptideo",
                "forma": "Peptídeo",
                "objetivo": fonte["objetivo"],
                "taxa_sucesso": fonte["taxa_sucesso"],
                "composicao": composicao,
                "modo_de_uso": (
                    "Dose, via e frequência de cada ativo não constam na ficha "
                    "recebida; ver conferência pendente abaixo."
                ),
                "duracao": fonte["duracao"],
                "beneficios": fonte["beneficios"],
                "monitoramento": fonte["monitoramento"],
                "contraindicacoes": fonte["contraindicacoes"],
                "pendencias": pendencias,
            }
        )

    assert total_itens == 38, f"esperados 38 itens, vieram {total_itens}"
    assert total_ligados == 38, f"esperados 38 itens ligados, vieram {total_ligados}"
    assert Counter(p["categoria"] for p in importados) == Counter(
        {
            "Recuperação": 6,
            "Outros": 2,
            "Cardiovascular": 2,
            "Emagrecimento": 2,
            "Gut Health": 2,
            "Anti-aging": 1,
            "Nootrópicos": 1,
            "GH / Secretagogos": 1,
            "Imunidade": 1,
        }
    )

    dados["protocolos"] = preservados + importados
    meta = dados.setdefault("meta", {})
    meta["protocolos_peptideos"] = {
        "descricao": "Protocolos de peptídeos importados do Word de fichas, conferidos contra o resumo em PDF (Etapa 9). A ficha lista os ativos sem dose/via/frequência por item.",
        "fonte": "Protocolos_-_Pept_deos.docx",
        "conferencia_resumo": "RESUMO_-_Protocolos_Peptideos.pdf",
        "contagens": {
            "protocolos": len(importados),
            "itens_composicao": total_itens,
            "itens_ligados_a_ficha_peptideo": total_ligados,
            "itens_sem_dose_via_frequencia_na_fonte": total_itens,
        },
    }
    caminho.write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(
        f"OK: {len(preservados)} preservados (205 orais + 23 injetáveis) + "
        f"{len(importados)} peptídeos ({total_itens} itens, {total_ligados} ligados, "
        f"dose/via/frequência não informadas na fonte)"
    )


if __name__ == "__main__":
    main()
