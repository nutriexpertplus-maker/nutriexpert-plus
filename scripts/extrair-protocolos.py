#!/usr/bin/env python3
"""Extrai os 205 protocolos oficiais de Protocolos.docx para data/protocolos.json.

Uso: python3 scripts/extrair-protocolos.py [caminho/Protocolos.docx]
Liga cada item de composição a um ativo de data/ativos.json por nome
normalizado (sem acento/caixa) ou apelido, preferindo o nome exato do ativo.
Nada é inventado: duração quebrada no documento vira null e doses coladas
ao nome são separadas com registro em meta.normalizacoes.
"""
import json
import re
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DOCX = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "workspace/user/files/Protocolos.docx"
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def norm(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto)
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texto.lower().strip())


def slug(texto: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", norm(texto)).strip("-")


def paragrafos(docx: Path) -> list[str]:
    with zipfile.ZipFile(docx) as z:
        xml = z.read("word/document.xml")
    raiz = ET.fromstring(xml)
    return [
        "".join(n.text or "" for n in p.iter(W + "t")).strip()
        for p in raiz.iter(W + "p")
    ]


# Doses coladas ao nome no documento original: (nome, dose) -> (nome, dose)
NORMALIZACOES = {
    ("Vitamina K2", "MK-780mcg"): ("Vitamina K2 MK-7", "80mcg"),
    ("Vitamina K2", "MK-740mcg"): ("Vitamina K2 MK-7", "40mcg"),
    ("Indol-", "3-carbinol200mg"): ("Indol-3-carbinol", "200mg"),
    ("Ômega 3", "DHA1g"): ("Ômega 3", "1g (DHA)"),
    ("Piridoxal", "5 fosfato3mg"): ("Piridoxal 5-fosfato", "3mg"),
    ("Piridoxal", "5-fosfato25mg"): ("Piridoxal 5-fosfato", "25mg"),
    ("Leucina:valina:isoleucina", "4:1:11g"): ("Leucina:valina:isoleucina", "11g (proporção 4:1:1)"),
    ("Vitamina D3", "vegana1000UI"): ("Vitamina D3", "1000UI (vegana)"),
}

# Apelido ambíguo (existe em dois ativos): decisão registrada para revisão.
AMBIGUOS_RESOLVIDOS = {"ferro quelato": "ferro-quelado"}


def main() -> None:
    ativos = json.loads((RAIZ / "data/ativos.json").read_text(encoding="utf-8"))["ativos"]
    por_nome = {norm(a["nome"]): a["id"] for a in ativos}
    por_apelido: dict[str, set[str]] = {}
    for a in ativos:
        for apelido in a.get("apelidos", []):
            por_apelido.setdefault(norm(apelido), set()).add(a["id"])

    paras = paragrafos(DOCX)
    inicios = [i for i, p in enumerate(paras) if p in ("Suplementação", "plementação", "lementação")]
    blocos = []
    for j, s in enumerate(inicios):
        e = inicios[j + 1] if j + 1 < len(inicios) else len(paras)
        blocos.append([p for p in paras[s:e] if p])

    protocolos, vistos, duplicados = [], set(), []
    normalizacoes, nao_casados, ambiguos = [], [], []
    total_itens = casados = 0
    ids_usados: set[str] = set()

    for b in blocos:
        categoria, forma, titulo = b[1], b[2], b[3]
        if titulo in vistos:
            duplicados.append(titulo)
            continue
        vistos.add(titulo)

        objetivo = next((p.removeprefix("Objetivo:").strip() for p in b if p.startswith("Objetivo:")), "")
        i_comp, i_modo = b.index("Ativos e Dosagens"), b.index("Modo de uso")
        i_dur = next(i for i, p in enumerate(b) if p.startswith("Duração total"))
        i_ben, i_avisos = b.index("Benefícios Esperados"), b.index("Avisos e Monitoramento")
        i_mon, i_contra = b.index("Monitoramento"), b.index("Contraindicações")

        resto_duracao = b[i_dur].removeprefix("Duração total").strip()
        duracao = resto_duracao if resto_duracao and norm(resto_duracao) != norm(forma) else None

        composicao = []
        pares = b[i_comp + 1 : i_modo]
        assert len(pares) % 2 == 0, f"composição ímpar em {titulo}: {pares}"
        for k in range(0, len(pares), 2):
            nome_original, dose_original = pares[k], pares[k + 1]
            nome, dose = NORMALIZACOES.get((nome_original, dose_original), (nome_original, dose_original))
            if (nome, dose) != (nome_original, dose_original):
                normalizacoes.append({
                    "protocolo": titulo, "antes": f"{nome_original} / {dose_original}",
                    "depois": f"{nome} / {dose}",
                })
            total_itens += 1
            chave = norm(nome)
            ativo_id = por_nome.get(chave)
            if ativo_id is None:
                candidatos = por_apelido.get(chave, set())
                if len(candidatos) == 1:
                    ativo_id = next(iter(candidatos))
                elif len(candidatos) > 1 and chave in AMBIGUOS_RESOLVIDOS:
                    ativo_id = AMBIGUOS_RESOLVIDOS[chave]
                    ambiguos.append({
                        "protocolo": titulo, "nome": nome,
                        "candidatos": sorted(candidatos), "escolhido": ativo_id,
                    })
            if ativo_id:
                casados += 1
            else:
                nao_casados.append({"protocolo": titulo, "nome": nome, "dose": dose})
            composicao.append({
                "ativo_nome_original": nome_original,
                "ativo_nome": nome,
                "dose": dose,
                "ativo_id": ativo_id,
            })

        pid = slug(titulo)
        base, n = pid, 2
        while pid in ids_usados:
            pid = f"{base}-{n}"; n += 1
        ids_usados.add(pid)

        protocolos.append({
            "id": pid,
            "titulo": titulo,
            "categoria": categoria,
            "forma": forma,
            "objetivo": objetivo,
            "composicao": composicao,
            "modo_de_uso": "\n".join(b[i_modo + 1 : i_dur]),
            "duracao": duracao,
            "beneficios": b[i_ben + 1 : i_avisos],
            "monitoramento": b[i_mon + 1 : i_contra],
            "contraindicacoes": b[i_contra + 1 :],
        })

    protocolos.sort(key=lambda p: norm(p["titulo"]))
    dados = {
        "meta": {
            "descricao": "Protocolos oficiais NutriExpert extraídos de Protocolos.docx (Etapa 5).",
            "fonte": "Protocolos.docx",
            "contagens": {
                "blocos_no_documento": len(blocos),
                "protocolos": len(protocolos),
                "duplicados_exatos_removidos": duplicados,
                "itens_composicao": total_itens,
                "itens_casados_com_ativos": casados,
                "itens_nao_casados": len(nao_casados),
                "com_duracao": sum(1 for p in protocolos if p["duracao"]),
            },
            "normalizacoes_dose_colada": normalizacoes,
            "casamentos_ambiguos_resolvidos": ambiguos,
            "itens_nao_casados": nao_casados,
        },
        "protocolos": protocolos,
    }
    destino = RAIZ / "data/protocolos.json"
    destino.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(dados["meta"]["contagens"], ensure_ascii=False, indent=1))
    print("normalizações:", len(normalizacoes), "| ambíguos:", ambiguos, "| não casados:", nao_casados)


if __name__ == "__main__":
    main()
