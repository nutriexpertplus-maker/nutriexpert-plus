#!/usr/bin/env python3
"""Importa Dose por Indicação dos orais (data/fontes/dose-por-indicacao-orais.json)
para ficha.dose_por_indicacao dos ativos listados, em data/ativos.json.

- Fonte: somente ficha atual do ativo e protocolos da proprietária
  (origem citada item a item). Aprovado por ela em 14/12/2026,
  começando pelo NAC, após auditoria docs/auditoria-variantes-dosagem.md.
- Só toca nos ativos da fonte; nenhum outro registro muda.
- Idempotente: rodar de novo não duplica nem altera o resultado.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data" / "fontes" / "dose-por-indicacao-orais.json"
BASE = RAIZ / "data" / "ativos.json"


def main() -> None:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    por_id = {a["id"]: a for a in dados["ativos"]}

    total_itens = 0
    for entrada in fonte["ativos"]:
        ativo = por_id[entrada["ativo_id"]]
        assert ativo.get("via") == "oral", f"{ativo['id']} não é oral"
        itens = []
        for item in entrada["itens"]:
            registro = {
                "indicacao": item["indicacao"],
                "dose": item["dose"],
                "via": item.get("via", "Oral"),
            }
            if item.get("frequencia"):
                registro["frequencia"] = item["frequencia"]
            if item.get("observacao"):
                registro["observacao"] = item["observacao"]
            if item.get("origem"):
                registro["origem"] = item["origem"]
            if item.get("revisao"):
                registro["revisao"] = True
            itens.append(registro)
        ativo.setdefault("ficha", {})["dose_por_indicacao"] = itens
        total_itens += len(itens)
        print(f"{ativo['id']}: {len(itens)} itens")

    BASE.write_text(
        json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"OK: {len(fonte['ativos'])} fichas, {total_itens} itens de Dose por Indicação.")


if __name__ == "__main__":
    main()
