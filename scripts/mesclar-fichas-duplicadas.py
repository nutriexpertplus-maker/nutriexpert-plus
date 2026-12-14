#!/usr/bin/env python3
"""Mescla na ficha única as informações diferentes das fichas
duplicadas/variantes de cada substância (fonte versionada
data/fontes/mesclagem-fichas-duplicadas.json, gerada por
scripts/extrair-fichas-duplicadas.py somente das fontes da proprietária).

Pedido dela (14/12/2026): juntar numa ficha só o que há de diferente
em todas as fichas do NAC e fazer o mesmo nas demais; divergências
ficam como pendências em aberto para ela decidir depois.

- União com deduplicação por semelhança: texto equivalente (mesmo
  conteúdo, outra grafia/acento) não duplica; informação diferente entra.
- Divergência (dose, evidência, categoria, meia-vida) NÃO é resolvida:
  vira ficha.pendencias + selo "conferencia_pendente" e entra no
  registro docs/pendencias-fichas-mescladas.md. O valor exibido hoje
  continua o mesmo, sem esconder as outras versões.
- Só toca nos ativos-alvo da fonte; IDs, contagens, protocolos,
  Dose por Indicação e interações estruturadas (Zinco quelado) ficam.
- Idempotente: rodar de novo não duplica nem muda o resultado.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "data/fontes/mesclagem-fichas-duplicadas.json"
BASE = RAIZ / "data/ativos.json"
PENDENCIAS_DOC = RAIZ / "docs/pendencias-fichas-mescladas.md"
SELO = "conferencia_pendente"


def norm(s) -> str:
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def tokens(s) -> set:
    return set(norm(s).split())


def semelhante(a: str, b: str, limiar: float = 0.72) -> bool:
    ta, tb = tokens(a), tokens(b)
    if not ta or not tb:
        return norm(a) == norm(b)
    contencao = len(ta & tb) / min(len(ta), len(tb))
    return contencao >= limiar


def como_lista(valor) -> list:
    if not valor:
        return []
    if isinstance(valor, list):
        return list(valor)
    return [valor]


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
    resultado = list(atual)
    adicionados = 0
    for novo in novos:
        novo = re.sub(r"\s+", " ", str(novo)).strip()
        if not novo:
            continue
        if any(semelhante(novo, texto_item(item), limiar) for item in resultado):
            continue
        resultado.append(novo)
        adicionados += 1
    return resultado, adicionados


def unir_interacoes(atual: list, novas: list, proprios: set | None = None) -> tuple[list, int]:
    """Dedup por par de parceiros (ordem/grafia não importam)."""
    def par(texto: str):
        rotulo = texto.split(" — ")[0]
        lados = [norm(l) for l in rotulo.split(" + ") if l.strip()]
        return frozenset(lados) if len(lados) == 2 else None

    pares = {par(texto_item(i)) for i in atual} - {None}
    parceiros_estruturados = {norm(i["parceiro"]) for i in atual
                              if isinstance(i, dict) and "parceiro" in i}
    resultado, adicionados = list(atual), 0
    for nova in novas:
        nova = re.sub(r"\s+", " ", str(nova)).strip()
        p = par(nova)
        # conteúdo trocado na fonte (ex.: interações da Berberina dentro da
        # ficha da L-Carnitina) não entra: um lado tem de ser esta ficha
        if not nova or p is None or p in pares:
            continue
        if proprios is not None and not (p & proprios):
            continue
        if p & parceiros_estruturados:
            continue  # já existe como interação estruturada (ex.: Zinco quelado)
        if any(semelhante(nova, texto_item(i), 0.85) for i in resultado):
            continue
        resultado.append(nova)
        if p:
            pares.add(p)
        adicionados += 1
    return resultado, adicionados


def unir_frases(texto_atual: str, frases_novas: list) -> tuple[str, int]:
    atual = (texto_atual or "").strip()
    adicionados = []
    for frase in frases_novas:
        frase = re.sub(r"\s+", " ", str(frase)).strip()
        if len(frase) <= 12:
            continue
        if atual and semelhante(frase, atual, 0.62):
            continue
        if any(semelhante(frase, f, 0.72) for f in adicionados):
            continue
        adicionados.append(frase)
    if not adicionados:
        return atual, 0
    junto = " ".join(adicionados)
    return (f"{atual} {junto}".strip() if atual else junto), len(adicionados)


def main() -> None:
    fonte = json.loads(FONTE.read_text(encoding="utf-8"))
    dados = json.loads(BASE.read_text(encoding="utf-8"))
    por_id = {a["id"]: a for a in dados["ativos"]}
    relatorio = []

    for entrada in fonte["ativos"]:
        ativo = por_id[entrada["ativo_id"]]
        ficha = ativo.setdefault("ficha", {})
        antes = json.dumps(ativo, ensure_ascii=False, sort_keys=True)
        contagens = {}

        # apelidos (grafias das fichas duplicadas viram apelido, busca acha)
        novos_apelidos = [a for a in entrada["apelidos"]
                          if norm(a) != norm(ativo["nome"])]
        apelidos, n = unir_lista(ativo.get("apelidos", []), novos_apelidos, 0.95)
        ativo["apelidos"] = apelidos
        contagens["apelidos"] = n

        for campo in ("beneficios", "pesquisas", "sinergias"):
            atual = como_lista(ficha.get(campo))
            # sinergias/benefícios em texto solto com ';' viram itens
            if len(atual) == 1 and isinstance(atual[0], str) and ";" in atual[0]:
                atual = [x.strip() for x in atual[0].split(";") if x.strip()]
            ficha[campo], contagens[campo] = unir_lista(
                atual, entrada[campo], 0.85 if campo == "sinergias" else 0.72)

        proprios = {norm(ativo["nome"])} | {norm(a) for a in ativo["apelidos"]}
        ficha["interacoes"], contagens["interacoes"] = unir_interacoes(
            como_lista(ficha.get("interacoes")), entrada["interacoes"], proprios)
        if ficha["interacoes"]:
            ficha.pop("interacoes_status", None)

        for campo in ("o_que_e", "observacoes", "mecanismo"):
            ficha[campo], contagens[campo] = unir_frases(
                ficha.get(campo, ""), entrada["frases"][campo])
        # contraindicações: itens separados por ';', sem repetir equivalente
        itens_contra = [x.strip() for x in (ficha.get("contraindicacoes") or "").split(";")
                        if x.strip()]
        itens_contra, contagens["contraindicacoes"] = unir_lista(
            itens_contra, entrada["frases"]["contraindicacoes"], 0.72)
        ficha["contraindicacoes"] = "; ".join(itens_contra)

        mencionados = [m for m in ativo.get("protocolos_mencionados", [])
                       if isinstance(m, str)]
        outros = [m for m in ativo.get("protocolos_mencionados", [])
                  if not isinstance(m, str)]
        mencionados, contagens["protocolos_mencionados"] = unir_lista(
            mencionados, entrada["protocolos_mencionados"], 0.9)
        ativo["protocolos_mencionados"] = mencionados + outros

        # pendências abertas: nunca resolvidas aqui
        pendencias = [p["texto"] for p in entrada["pendencias"]]
        if pendencias:
            ficha["pendencias"] = pendencias
            if SELO not in ativo.setdefault("selos", []):
                ativo["selos"].append(SELO)
        else:
            ficha.pop("pendencias", None)

        mudou = json.dumps(ativo, ensure_ascii=False, sort_keys=True) != antes
        relatorio.append((ativo["id"], ativo["nome"], contagens,
                          len(pendencias), mudou))

    BASE.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n",
                    encoding="utf-8")

    # registro de pendências para ela decidir depois
    linhas = [
        "# Pendências das fichas mescladas — para decidir depois",
        "",
        "Pedido de Lucimar (14/12/2026): juntar numa ficha só as informações",
        "diferentes de todas as fichas duplicadas/variantes de cada substância",
        "(começando pelo NAC) e **deixar as pendências em aberto** para ela",
        "decidir depois. Nada abaixo foi resolvido na mesclagem: a ficha segue",
        "exibindo o valor de hoje, com selo **Conferência pendente** e as outras",
        "versões registradas na própria ficha.",
        "",
        f"Substâncias mescladas: {len(fonte['ativos'])}. "
        f"Pendências abertas: {sum(len(a['pendencias']) for a in fonte['ativos'])} "
        f"em {sum(1 for a in fonte['ativos'] if a['pendencias'])} substâncias.",
        "",
    ]
    for entrada in fonte["ativos"]:
        if not entrada["pendencias"]:
            continue
        linhas.append(f"## {entrada['nome']} (`{entrada['ativo_id']}`)")
        linhas.append("")
        linhas.append("Fichas juntadas: " + "; ".join(entrada["fichas_fontes"]) + ".")
        linhas.append("")
        for p in entrada["pendencias"]:
            linhas.append(f"- [ ] {p['texto']}")
        linhas.append("")
    if fonte.get("nao_mapeadas_ativos_docx"):
        linhas += [
            "## Ficha não mesclada por ambiguidade",
            "",
            "- [ ] **Ferro Quelato** (ATIVOS.docx): o nome serve de apelido tanto "
            "para Ferro quelado quanto para Ferro bisglicinato na base atual, "
            "então a ficha não foi juntada a nenhuma das duas. Decidir a qual "
            "substância ela pertence.",
            "",
        ]
    PENDENCIAS_DOC.write_text("\n".join(linhas), encoding="utf-8")

    total = {campo: sum(r[2][campo] for r in relatorio)
             for campo in relatorio[0][2]}
    print(f"ativos-alvo: {len(relatorio)}; alterados nesta rodada: "
          f"{sum(1 for r in relatorio if r[4])}")
    print("adicionados:", total)
    print(f"pendências abertas: {sum(r[3] for r in relatorio)}")
    for aid, nome, contagens, pend, mudou in relatorio:
        if aid == "n-acetilcisteina" or sum(contagens.values()) >= 8:
            print(aid, contagens, "pendências:", pend)


if __name__ == "__main__":
    main()
