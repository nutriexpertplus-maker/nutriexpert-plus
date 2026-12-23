#!/usr/bin/env python3
"""Grava as incompatibilidades de mescla injetável (tabela Pineda do
caderno NotebookLM da proprietária) nas fichas injetáveis, como tipo
próprio "incompatibilidade_mescla". Par com os dois lados na base
entra nas duas fichas (o espelhamento da Sinergia não duplica);
par com um lado só entra na ficha existente com o parceiro nomeado;
nome sem ficha injetável fica pendente nos docs, sem ficha inventada.
Idempotente: segunda rodada não acrescenta nada."""
import json
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = RAIZ / "data/ativos.json"
FONTE = RAIZ / "data/fontes/incompatibilidades-mescla-injetaveis.json"
TIPO = "incompatibilidade_mescla"
CREDITO = ("Orientação prática da tabela de incompatibilidades do "
           "laboratório Pineda (caderno NotebookLM da proprietária), "
           "sem bibliografia — aguardando revisão dela. Não é "
           "interação de suplementação oral.")


def norm(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def ja_cobre(ficha: dict, parceiro: str, dono: str) -> bool:
    """True se a ficha já registra este par (estruturado ou texto)."""
    for item in ficha.get("interacoes") or []:
        if isinstance(item, dict) and "parceiro" in item:
            if norm(item["parceiro"]) == norm(parceiro):
                return True
        elif isinstance(item, str):
            texto = norm(item)
            # Texto antigo "A + B — ..." cobrindo os dois nomes.
            if norm(parceiro).split(" (")[0] in texto and \
                    norm(dono).split(" (")[0] in texto:
                return True
            if "complexo b (com/sem b1)" in texto and \
                    parceiro in ("Complexo B", "Complexo B sem B1"):
                return True
    return False


def main() -> None:
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    por_id = {a["id"]: a for a in dados["ativos"]}
    mapa = fonte["mapeamento"]

    def ativo(nome: str):
        id_ = mapa.get(nome)
        return por_id.get(id_) if id_ else None

    def acrescentar(dono_nome: str, parceiro_nome: str, texto: str) -> bool:
        dono = ativo(dono_nome)
        if dono is None:
            return False
        ficha = dono["ficha"]
        if ja_cobre(ficha, parceiro_nome, dono_nome):
            return False
        parceiro = ativo(parceiro_nome)
        entrada = {"parceiro": parceiro_nome, "tipo": TIPO, "texto": texto}
        if parceiro is not None:
            entrada["parceiro_id"] = parceiro["id"]
        ficha.setdefault("interacoes", []).append(entrada)
        return True

    pares = fonte["pares"]
    com_ficha = [p for p in pares if ativo(p[0]) or ativo(p[1])]
    sem_ficha = [p for p in pares if not ativo(p[0]) and not ativo(p[1])]
    novas = 0
    fichas_tocadas = set()
    for a, b in pares:
        texto = (f"Não associar {a} e {b} na mesma mescla/preparação "
                 f"injetável; se ambos forem prescritos, aplicar em "
                 f"mesclas separadas. {CREDITO}")
        for dono, parceiro in ((a, b), (b, a)):
            if acrescentar(dono, parceiro, texto):
                novas += 1
                fichas_tocadas.add(mapa[dono])

    for nome in fonte["sempre_isolados_ev"]:
        texto = (f"{nome}: administração EV sempre isolada, sozinho na "
                 f"preparação" + (" (a tabela anota 600 mg)" if nome == "Ácido Alfa Lipóico" else "")
                 + f". {CREDITO}")
        if acrescentar(nome, "Administração EV isolada", texto):
            novas += 1
            fichas_tocadas.add(mapa[nome])

    for regra in fonte["regras"]:
        if acrescentar(regra["ativo"], regra["rotulo"],
                       f"{regra['texto']} {CREDITO}"):
            novas += 1
            fichas_tocadas.add(mapa[regra["ativo"]])

    inj = [a for a in dados["ativos"] if a["via"] == "injetavel"]
    sem_interacao = [a["nome"] for a in inj if not a["ficha"].get("interacoes")]
    dados["meta"]["incompatibilidades_mescla_2026_12_23"] = {
        "fonte": fonte["fonte"],
        "script": "scripts/importar-incompatibilidades-mescla.py",
        "pares_total": len(pares),
        "pares_com_ficha_injetavel": len(com_ficha),
        "pares_sem_nenhuma_ficha": [f"{a} × {b}" for a, b in sem_ficha],
        "nomes_sem_ficha_injetavel": sorted(
            n for n, id_ in mapa.items() if not id_),
        "injetaveis_sem_interacao_apos": len(sem_interacao),
        "nota": "Tipo próprio incompatibilidade_mescla na Sinergia das "
                "apresentações injetáveis; pares já registrados em texto "
                "nas fichas não foram duplicados.",
    }
    BASE.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n",
                    encoding="utf-8")
    print(f"pares {len(pares)} | com ficha {len(com_ficha)} | "
          f"sem nenhuma ficha {len(sem_ficha)} | entradas novas {novas} | "
          f"fichas tocadas {len(fichas_tocadas)} | "
          f"injetáveis sem interação agora {len(sem_interacao)}")


if __name__ == "__main__":
    main()
