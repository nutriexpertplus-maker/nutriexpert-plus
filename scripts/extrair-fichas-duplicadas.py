#!/usr/bin/env python3
"""Extrai, das fontes da proprietária, o conteúdo das fichas duplicadas/
variantes de cada substância e grava a fonte versionada da mesclagem
(data/fontes/mesclagem-fichas-duplicadas.json).

Pedido dela (14/12/2026): "junte todas as informações diferentes que há
em todas as fichas de todos os NAC em uma só, e faça assim nas demais,
porque vi que são fichas diferentes. Deixe estas pendências em aberto
para eu decidir depois."

Fontes (somente material dela, nada de sistema de referência):
- ATIVOS.docx (fichas ricas, com duplicadas) em ~/workspace/user/files
- Versão 2 (base consolidada JSON) em ~/workspace/nutriexpert-versoes/v2
- Fusão Etapa 1 (registros de origem dos 253 cards + V1, e conflitos)
  em ~/workspace/nutriexpert-versoes/fusao/ativos-fundidos.json
- Base atual data/ativos.json (só para mapear nome -> ativo)

A fonte gerada guarda, por ativo-alvo, a UNIÃO do conteúdo das fichas
(benefícios, pesquisas, interações, sinergias, frases de o que é /
observações / mecanismo / contraindicações, apelidos, protocolos
mencionados) e as DIVERGÊNCIAS entre fontes como pendências abertas —
nenhuma divergência é resolvida aqui. Quem aplica na base, com
deduplicação, é scripts/mesclar-fichas-duplicadas.py (idempotente).
"""
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
HOME = Path.home()
ATIVOS_DOCX = HOME / "workspace/user/files/ATIVOS.docx"
FUSAO = HOME / "workspace/nutriexpert-versoes/fusao/ativos-fundidos.json"
V2_GLOB = "workspace/nutriexpert-versoes/v2/assets/*.json"
FONTE_SAIDA = RAIZ / "data/fontes/mesclagem-fichas-duplicadas.json"

# 12 substâncias com múltiplas doses nas fontes (docs/auditoria-variantes-dosagem.md)
DOSE_VARIANTES = [
    "n-acetilcisteina", "curcuma", "camellia-sinensis", "cistina",
    "fosfatidilserina", "picolinato-de-cromo", "zinco-quelado",
    "l-teanina", "l-carnitina", "imunel", "rutina", "bifidobacterium-lactis",
]
# Variantes de grafia fundidas na Etapa 1 (relatorio-fusao.md)
GRAFIA_VARIANTES = [
    "acido-alfa-lipoico", "n-acetilcisteina", "curcuma", "magnesio-quelado",
    "zinco-quelado", "ferro-quelado", "fosfatidilserina",
    "piridoxal-5-fosfato", "vitamina-k2-mk-7", "indol-3-carbinol",
    "lactobacillus-reuteri", "lactobacillus-acidophilus", "cistina",
    "camellia-sinensis", "bifidobacterium-lactis", "picolinato-de-cromo",
    "l-teanina", "passiflora-coerulea-crisina",
]
MAPA_MANUAL = {"indol": "indol-3-carbinol"}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def frases(texto: str) -> list[str]:
    texto = re.sub(r"\s+", " ", texto or "").strip()
    if not texto:
        return []
    partes = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9(])", texto)
    return [p.strip() for p in partes if len(p.strip()) > 12]


def limpar(t: str) -> str:
    t = re.sub(r"_+", " ", t)
    return re.sub(r"\s+", " ", t).strip(" \n")


# ---------------------------------------------------------------- ATIVOS.docx
def extrair_fichas_docx() -> list[dict]:
    import docx

    doc = docx.Document(str(ATIVOS_DOCX))
    paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    starts = [i for i, t in enumerate(paras) if t == "Também conhecido como:"]
    fichas = []
    for k, s in enumerate(starts):
        end = (starts[k + 1] - 5) if k + 1 < len(starts) else len(paras)
        seg = [limpar(t) for t in paras[s - 5 : end]]
        if len(seg) < 6 or seg[5] != "Também conhecido como:":
            continue
        # nome pode vir grudado no fim da ficha anterior (separador + nome)
        nome = seg[3]
        if " Lactobacillus " in nome:
            nome = "Lactobacillus " + nome.split(" Lactobacillus ")[-1]
        elif any(m in nome for m in ("Sinergia:", "Cuidado", "Síndrome")):
            nome = nome.split()[-1]
        if nome in ("Wellmune", "Quelato", "paracasei", "casei", "plantarum"):
            nome = {"Quelato": "Magnésio Quelato", "paracasei": "Lactobacillus paracasei",
                    "casei": "Lactobacillus casei", "plantarum": "Lactobacillus plantarum"}.get(nome, nome)
        ficha = {
            "fonte": "ATIVOS.docx",
            "nome_fonte": nome,
            "categoria": seg[0],
            "evidencia": seg[2],
            "descricao_curta": seg[4],
            "apelidos": [],
            "beneficios": [],
            "pesquisas": [],
            "interacoes": [],
            "sinergias": [],
            "protocolos_mencionados": [],
            "frases": {"o_que_e": [], "observacoes": [], "mecanismo": [], "contraindicacoes": []},
            "dose_tipica": "",
            "meia_vida": "",
        }
        i = 6
        while i < len(seg) and seg[i] not in (
            "Visão GeralProtocolosPesquisaSinergia", "Visão Geral", "O que é",
        ):
            ficha["apelidos"].append(seg[i])
            i += 1
        # seções nomeadas
        def apos(rotulo):
            return seg.index(rotulo) + 1 if rotulo in seg else None

        j = apos("O que é")
        if j is not None and j < len(seg):
            ficha["frases"]["o_que_e"] = frases(seg[j])
        j = apos("Benefícios Comprovados")
        if j is not None:
            while j < len(seg) and seg[j] != "Observações":
                if seg[j].isdigit() and j + 1 < len(seg):
                    ficha["beneficios"].append(seg[j + 1])
                    j += 2
                else:
                    j += 1
        j = apos("Observações")
        if j is not None and j < len(seg):
            obs = seg[j]
            m = re.split(r"—\s*Contraindicações(?:/cautelas)?:", obs)
            if len(m) > 1:
                obs, resto = m[0], m[1]
                m2 = re.split(r"—\s*Sinergias?:", resto)
                ficha["frases"]["contraindicacoes"] = [x.strip() for x in m2[0].split(";") if len(x.strip()) > 12]
                if len(m2) > 1:
                    ficha["sinergias"] = [x.strip() for x in m2[1].split(";") if x.strip()]
            else:
                m2 = re.split(r"—\s*Sinergias?:", obs)
                if len(m2) > 1:
                    obs = m2[0]
                    ficha["sinergias"] = [x.strip() for x in m2[1].split(";") if x.strip()]
            ficha["frases"]["observacoes"] = frases(obs)
        # Fatos Rápidos (pares rótulo/valor)
        for rotulo, campo in (("Nível de Evidência", "evidencia"),
                              ("Meia-vida", "meia_vida")):
            j = apos(rotulo)
            if j is not None and j < len(seg):
                ficha[campo] = seg[j]
        j = apos("Mecanismo de Ação")
        if j is not None and j < len(seg):
            ficha["frases"]["mecanismo"] = frases(seg[j])
        j = apos("Dose Típica")
        if j is not None and j < len(seg):
            ficha["dose_tipica"] = seg[j]
            k = j + 1
            while k + 1 < len(seg) and re.fullmatch(r"(19|20)\d\d", seg[k + 1]):
                ficha["pesquisas"].append(f"{seg[k]} - {seg[k + 1]}")
                k += 2
        # protocolos mencionados (trios título/objetivo/forma)
        j = apos("Protocolos que utilizam este peptídeo")
        if j is not None:
            while j + 2 < len(seg) and seg[j] != "Interações conhecidas":
                ficha["protocolos_mencionados"].append(seg[j])
                j += 3
        # interações: última seção, pares rótulo/texto
        if "Interações conhecidas" in seg:
            j = len(seg) - 1 - seg[::-1].index("Interações conhecidas") + 1
            while j + 1 < len(seg):
                rotulo, texto = seg[j], seg[j + 1]
                if " + " in rotulo:
                    ficha["interacoes"].append(f"{rotulo} — {texto}")
                    j += 2
                else:
                    j += 1
        fichas.append(ficha)
    return fichas


# ------------------------------------------------------------------- mapeamento
def main() -> None:
    base = json.loads((RAIZ / "data/ativos.json").read_text(encoding="utf-8"))
    orais = [a for a in base["ativos"] if a["via"] != "injetavel"]
    por_id = {a["id"]: a for a in base["ativos"]}
    nome_idx, ap_idx = defaultdict(list), defaultdict(list)
    for a in orais:
        nome_idx[norm(a["nome"])].append(a)
        for ap in a["apelidos"]:
            ap_idx[norm(ap)].append(a)

    def resolver(nome: str):
        if norm(nome) in MAPA_MANUAL:
            return por_id.get(MAPA_MANUAL[norm(nome)])
        for idx in (nome_idx, ap_idx):
            cands = idx.get(norm(nome), [])
            if cands:
                subs = {c["substancia_id"] for c in cands}
                return cands[0] if len(subs) == 1 else None
        return None

    fichas_docx = extrair_fichas_docx()
    por_ativo = defaultdict(list)
    nao_mapeadas = []
    for ficha in fichas_docx:
        ativo = resolver(ficha["nome_fonte"])
        if ativo:
            por_ativo[ativo["id"]].append(ficha)
        else:
            nao_mapeadas.append(ficha["nome_fonte"])

    fusao = json.loads(FUSAO.read_text(encoding="utf-8"))
    fusao_por_id = {a["id"]: a for a in fusao["ativos"]}
    com_conflito = [a["id"] for a in fusao["ativos"] if a.get("conflitos")]

    duplicadas = [aid for aid, fs in por_ativo.items() if len(fs) > 1]
    alvos = sorted(set(duplicadas) | set(DOSE_VARIANTES) |
                   set(GRAFIA_VARIANTES) | set(com_conflito))
    alvos = [aid for aid in alvos if aid in por_id]

    # Versão 2
    v2_path = next(HOME.glob(V2_GLOB))
    v2 = json.loads(v2_path.read_text(encoding="utf-8"))
    v2_por_ativo = defaultdict(list)
    for reg in v2["ativos"]:
        ativo = resolver(reg["nome"])
        if ativo and ativo["id"] in alvos:
            v2_por_ativo[ativo["id"]].append(reg)

    saida = {
        "descricao": (
            "União do conteúdo das fichas duplicadas/variantes de cada "
            "substância, extraída somente das fontes da proprietária "
            "(ATIVOS.docx, Versão 2, fusão Etapa 1 com os 253 cards). "
            "Divergências ficam como pendências abertas para ela decidir."
        ),
        "gerado_por": "scripts/extrair-fichas-duplicadas.py",
        "aplicado_por": "scripts/mesclar-fichas-duplicadas.py",
        "nao_mapeadas_ativos_docx": sorted(set(nao_mapeadas)),
        "ativos": [],
    }

    for aid in alvos:
        ativo = por_id[aid]
        entrada = {
            "ativo_id": aid,
            "nome": ativo["nome"],
            "fichas_fontes": [],
            "apelidos": [],
            "beneficios": [],
            "pesquisas": [],
            "interacoes": [],
            "sinergias": [],
            "protocolos_mencionados": [],
            "frases": {"o_que_e": [], "observacoes": [], "mecanismo": [],
                       "contraindicacoes": []},
            "pendencias": [],
        }
        divergencias = defaultdict(dict)  # campo -> valor_norm -> (valor, fontes)

        def divergencia(campo, valor, fonte):
            valor = limpar(str(valor or ""))
            if not valor or valor == "—":
                return
            chave = norm(valor)
            atual = divergencias[campo].get(chave)
            if atual:
                if fonte not in atual[1]:
                    atual[1].append(fonte)
            else:
                divergencias[campo][chave] = (valor, [fonte])

        for ficha in por_ativo.get(aid, []):
            entrada["fichas_fontes"].append(
                f"ATIVOS.docx: {ficha['nome_fonte']} ({ficha['dose_tipica'] or 'sem dose'})")
            entrada["apelidos"] += [ficha["nome_fonte"]] + ficha["apelidos"]
            entrada["beneficios"] += ficha["beneficios"]
            entrada["pesquisas"] += ficha["pesquisas"]
            entrada["interacoes"] += ficha["interacoes"]
            entrada["sinergias"] += ficha["sinergias"]
            entrada["protocolos_mencionados"] += ficha["protocolos_mencionados"]
            for campo in entrada["frases"]:
                entrada["frases"][campo] += ficha["frases"][campo]
            divergencia("dose_tipica", ficha["dose_tipica"], f"ATIVOS.docx ({ficha['nome_fonte']})")
            divergencia("evidencia", ficha["evidencia"], f"ATIVOS.docx ({ficha['nome_fonte']})")
            divergencia("categoria", ficha["categoria"], f"ATIVOS.docx ({ficha['nome_fonte']})")
            divergencia("meia_vida", ficha["meia_vida"], f"ATIVOS.docx ({ficha['nome_fonte']})")

        for reg in v2_por_ativo.get(aid, []):
            entrada["fichas_fontes"].append(f"Versão 2: {reg['nome']} ({reg.get('dose') or 'sem dose'})")
            entrada["apelidos"] += [reg["nome"]] + (reg.get("aliases") or [])
            entrada["beneficios"] += reg.get("beneficios") or []
            entrada["pesquisas"] += [
                p if isinstance(p, str) else f"{p.get('titulo','')} - {p.get('ano','')}".strip(" -")
                for p in (reg.get("pesquisas") or [])]
            # V2 tem fichas trocadas embutidas em interacoes (ex.: Berberina
            # dentro da L-Carnitina): só entra par "A + B" de verdade
            entrada["interacoes"] += [
                texto for i in (reg.get("interacoes") or [])
                for texto in [i if isinstance(i, str)
                              else f"{i.get('ativo','')} — {i.get('descricao','')}".strip(" —")]
                if " + " in texto.split(" — ")[0]]
            if reg.get("sinergias"):
                entrada["sinergias"] += [x.strip() for x in re.split(r"[;\n]", reg["sinergias"]) if x.strip()]
            entrada["protocolos_mencionados"] += [
                p if isinstance(p, str) else p.get("titulo", "")
                for p in (reg.get("protocolos") or [])]
            entrada["frases"]["o_que_e"] += frases(reg.get("overview", ""))
            entrada["frases"]["observacoes"] += frases(reg.get("observacoes", ""))
            entrada["frases"]["mecanismo"] += frases(reg.get("mecanismo", ""))
            entrada["frases"]["contraindicacoes"] += [x.strip() for x in re.split(r"[;\n]", reg.get("contraindicacoes", "")) if len(x.strip()) > 12]
            divergencia("dose_tipica", reg.get("dose"), f"Versão 2 ({reg['nome']})")
            divergencia("evidencia", reg.get("evidencia"), f"Versão 2 ({reg['nome']})")
            divergencia("categoria", reg.get("categoria"), f"Versão 2 ({reg['nome']})")
            divergencia("meia_vida", reg.get("meiaVida"), f"Versão 2 ({reg['nome']})")

        fus = fusao_por_id.get(aid, {})
        registros = fus.get("registros_origem", {})
        for card in registros.get("base253", []):
            divergencia("dose_tipica", card.get("dose"), f"resumo 253 ({card.get('nome')})")
            divergencia("evidencia", card.get("evidencia"), f"resumo 253 ({card.get('nome')})")
            divergencia("categoria", card.get("categoria"), f"resumo 253 ({card.get('nome')})")
            divergencia("meia_vida", card.get("meiaVida"), f"resumo 253 ({card.get('nome')})")
        for card in registros.get("v1_cards", []):
            divergencia("dose_tipica", card.get("dose"), f"Versão 1 ({card.get('name')})")
            divergencia("evidencia", card.get("evidence"), f"Versão 1 ({card.get('name')})")
            divergencia("categoria", card.get("subcategory"), f"Versão 1 ({card.get('name')})")
            divergencia("meia_vida", card.get("halfLife"), f"Versão 1 ({card.get('name')})")
        # valor exibido hoje entra como uma das versões, sem privilégio
        divergencia("dose_tipica", ativo["dose_tipica"], "exibido hoje na ficha")
        divergencia("evidencia", ativo["evidencia"], "exibido hoje na ficha")
        divergencia("categoria", ativo["categoria"], "exibido hoje na ficha")
        divergencia("meia_vida", ativo["meia_vida"], "exibido hoje na ficha")

        rotulos = {"dose_tipica": "Dose típica", "evidencia": "Evidência",
                   "categoria": "Categoria", "meia_vida": "Meia-vida"}
        for campo, valores in divergencias.items():
            if len(valores) > 1:
                versoes = "; ".join(
                    f"“{valor}” ({', '.join(fontes)})"
                    for valor, fontes in valores.values())
                entrada["pendencias"].append({
                    "campo": campo,
                    "texto": f"{rotulos[campo]} diverge nas fontes: {versoes}. "
                             "Decidir qual versão vale — nenhuma foi escolhida na mesclagem.",
                })
        saida["ativos"].append(entrada)

    # ficha ambígua do ATIVOS.docx: pendência nas duas candidatas, sem mesclar
    if "Ferro Quelato" in nao_mapeadas:
        for entrada in saida["ativos"]:
            if entrada["ativo_id"] in ("ferro-quelado", "ferro-bisglicinato"):
                entrada["pendencias"].append({
                    "campo": "identidade",
                    "texto": "Existe uma ficha “Ferro Quelato” no ATIVOS.docx que não foi "
                             "juntada aqui: o nome serve de apelido tanto para Ferro quelado "
                             "quanto para Ferro bisglicinato. Decidir a qual substância ela pertence.",
                })

    FONTE_SAIDA.write_text(json.dumps(saida, ensure_ascii=False, indent=1) + "\n",
                           encoding="utf-8")
    print(f"fichas ATIVOS.docx: {len(fichas_docx)}; mapeadas: "
          f"{sum(len(v) for v in por_ativo.values())}; não mapeadas: {nao_mapeadas}")
    print(f"ativos-alvo: {len(alvos)} (duplicadas no ATIVOS: {len(duplicadas)})")
    print(f"pendências: {sum(len(a['pendencias']) for a in saida['ativos'])} "
          f"em {sum(1 for a in saida['ativos'] if a['pendencias'])} ativos")


if __name__ == "__main__":
    main()
