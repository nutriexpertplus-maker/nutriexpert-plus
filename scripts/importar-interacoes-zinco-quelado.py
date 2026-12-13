#!/usr/bin/env python3
"""Importa as 25 'Interações conhecidas' do Zinco quelado enviadas pela
proprietária em 13/12/2026 (data/fontes/zinco-quelado-interacoes.json)
para ficha.interacoes do ativo zinco-quelado em data/ativos.json.

- Cada parceiro é ligado à ficha dele (parceiro_id) por nome exato e,
  se não houver, por apelido exato (comparação sem acento/caixa);
  entre apresentações da mesma substância, prefere a oral.
  Parceiro sem ficha entra sem parceiro_id (sem link falso).
- As sinergias-resumo existentes (ficha.sinergias) são preservadas.
- Idempotente: rodar de novo não duplica nem altera o resultado.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data" / "fontes" / "zinco-quelado-interacoes.json"
BASE = RAIZ / "data" / "ativos.json"


def normalizar(texto: str) -> str:
    sem_acento = "".join(
        c for c in unicodedata.normalize("NFKD", str(texto))
        if not unicodedata.combining(c)
    )
    return re.sub(r"[^a-z0-9]+", " ", sem_acento.lower()).strip()


def resolver_parceiro(parceiro: str, ativos: list) -> str | None:
    alvo = normalizar(parceiro)
    por_nome = [a for a in ativos if normalizar(a["nome"]) == alvo]
    candidatos = por_nome or [
        a for a in ativos
        if any(normalizar(apelido) == alvo for apelido in a.get("apelidos", []))
    ]
    if not candidatos:
        return None
    orais = [a for a in candidatos if a.get("via") == "oral"]
    escolhidos = orais or candidatos
    assert len(escolhidos) == 1, (
        f"Parceiro ambíguo: {parceiro!r} -> {[a['id'] for a in escolhidos]}"
    )
    return escolhidos[0]["id"]


def main() -> None:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    ativos = dados["ativos"]

    zinco = next(a for a in ativos if a["id"] == fonte["ativo_id"])
    interacoes = []
    for item in fonte["interacoes"]:
        registro = {
            "parceiro": item["parceiro"],
            "tipo": item["tipo"],
            "texto": item["texto"],
        }
        parceiro_id = resolver_parceiro(item["parceiro"], ativos)
        if parceiro_id:
            registro["parceiro_id"] = parceiro_id
        interacoes.append(registro)

    assert len(interacoes) == 25, len(interacoes)
    assert len({i["parceiro"] for i in interacoes}) == 25, "parceiro duplicado"
    zinco["ficha"]["interacoes"] = interacoes

    dados["meta"]["interacoes_zinco_quelado"] = {
        "fonte": "Lista de 25 'Interações conhecidas' enviada pela proprietária em 13/12/2026; fonte versionada em data/fontes/zinco-quelado-interacoes.json",
        "script": "scripts/importar-interacoes-zinco-quelado.py",
        "total": len(interacoes),
        "sinergias": sum(1 for i in interacoes if i["tipo"] == "sinergia"),
        "competicao_cuidado": sum(
            1 for i in interacoes if i["tipo"] == "competicao_cuidado"
        ),
        "ligadas_a_ficha": sum(1 for i in interacoes if "parceiro_id" in i),
        "nota": "Substitui as 2 interações resumidas anteriores (Cobre e Vitamina C, agora na redação da proprietária, sem duplicar). Sinergias-resumo da ficha preservadas.",
    }

    BASE.write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    ligadas = [i for i in interacoes if "parceiro_id" in i]
    sem_ficha = [i["parceiro"] for i in interacoes if "parceiro_id" not in i]
    print(f"Interações importadas: {len(interacoes)} "
          f"({dados['meta']['interacoes_zinco_quelado']['sinergias']} sinergias, "
          f"{dados['meta']['interacoes_zinco_quelado']['competicao_cuidado']} competição/cuidado)")
    print(f"Ligadas a ficha: {len(ligadas)}; sem ficha: {sem_ficha or 'nenhuma'}")
    for i in interacoes:
        print(f" - {i['parceiro']} [{i['tipo']}] -> {i.get('parceiro_id', 'sem link')}")


if __name__ == "__main__":
    main()
