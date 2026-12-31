#!/usr/bin/env python3
"""Gera data/banco-marcadores-camadas.json.

Funde, sem duplicar identidade:
- 92 marcadores de análise (ids e resultados existentes intactos);
- catálogo Hermes Pardini de 831 exames (item ligado a 1 marcador
  funde nele; painel com vários componentes continua painel);
- presença/faixas candidatas dos 14 livros únicos (406 marcadores);
- 41 nomes novos dos livros (sinônimo × candidato aguardando decisão);
- base integrativa já conhecida (Ryuza livro/tabela/pediátrico, SARA,
  Gabriel de Carvalho como interpretação), provisória governando com
  rótulo por decisão da proprietária em 30/12/2026 — exceto a faixa
  já decidida por ela (Vitamina D 50–70), que manda acima de tudo.

Regras de honestidade:
- faixa normal extraída de livro é candidata: só vira utilizável
  depois de conferida na página (nenhuma nasce utilizável aqui);
- Caquet em unidade europeia guarda o texto original, sem conversão
  automática;
- divergência entre fontes fica visível; a escolha provisória é
  declarada e trocável, nunca silenciosa;
- faixa por sexo só governa com o sexo conhecido na leitura.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FONTES = RAIZ / "data" / "fontes-marcadores"

LIVROS = {
    "wallach": "Wallach — Interpretação de Exames Laboratoriais, 10ª ed. (2016)",
    "caquet": "René Caquet — 250 exames de laboratório, 12ª ed.",
    "bolso": "Manual de Sobrevivência para Nutrição Clínica, 2ª ed.",
    "maria-jose": "Maria José de Carvalho Costa — Interpretação de Exames Bioquímicos para o Nutricionista, 2ª ed.",
    "calixto-lima": "Calixto-Lima & Reis — Interpretação de Exames Laboratoriais Aplicados à Nutrição Clínica (trecho)",
    "cassia-bonar": "Cassia Bonar — curso de exames laboratoriais (slides)",
    "apostila-ana-paula": "Apostila de Exames Laboratoriais / Avaliação Nutricional",
    "karla-dantas": "Karla Jeane Dantas — Interpretação na Vivência Clínica do Nutricionista (slides)",
    "apostila-monique": "Apostila de Exames Laboratoriais (tabelas por perfil)",
    "hormonios": "Hormônios: guia de consulta rápida (2020)",
    "artmed-hepaticos": "Artmed — Interpretação de Exames Hepáticos (2022)",
    "gabriel-carvalho": "Gabriel de Carvalho — Interpretação de Exames Laboratoriais (slides)",
    "gabriel-veiga": "Gabriel Veiga — Ebook Exames laboratoriais (2021)",
    "urina-lais": "Laís Souza — Exames de Urina, parte 1 (slides)",
}

ROTULO_PROVISORIA = "integrativa provisória, aguardando sua revisão"
ROTULO_DECIDIDA = "faixa funcional definida por você"


def norm(texto):
    texto = unicodedata.normalize("NFKD", str(texto or ""))
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", texto.lower()).strip()


def slug(texto):
    return norm(texto).replace(" ", "-")


def numero(texto):
    texto = texto.strip().replace(".", "").replace(",", ".") if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", texto.strip()) else texto.strip().replace(",", ".")
    try:
        return float(texto)
    except ValueError:
        return None


def parse_faixa(texto, unidade_padrao):
    """Extrai min/max de textos como '88–92 fL', '<100 mg/dL', '>50'.

    Devolve None para valor-ponto/qualitativo/ambíguo — provisória
    governando exige faixa ou limite inequívoco.
    """
    t = texto.replace("−", "-")
    m = re.search(r"([<>≤≥])\s*([\d.,]+)", t)
    faixa = re.search(r"([\d.,]+)\s*[–—-]\s*([\d.,]+)", t)
    if faixa and not re.search(r"\bH\b.*\bM\b", t):
        a, b = numero(faixa.group(1)), numero(faixa.group(2))
        if a is not None and b is not None and b > a:
            return {"min": a, "max": b, "unidade": unidade_padrao}
    if m and not faixa:
        valor = numero(m.group(2))
        if valor is None:
            return None
        if m.group(1) in "<≤":
            return {"min": None, "max": valor, "unidade": unidade_padrao}
        return {"min": valor, "max": None, "unidade": unidade_padrao}
    return None


def parse_por_sexo(texto, unidade_padrao):
    variantes = []
    for sexo, rotulo in (("masculino", "H"), ("feminino", "M")):
        m = re.search(rf"\b{rotulo}\s+([^;]+)", texto)
        if not m:
            continue
        faixa = parse_faixa(m.group(1), unidade_padrao)
        if faixa:
            variantes.append({"sexo": sexo, **faixa})
    return variantes if len(variantes) == 2 else []


def candidata(fonte_id, fonte, texto, unidade, contexto="", governante=False, motivo="",
              min_explicito="parse", max_explicito="parse", variantes_explicitas=None, pagina_pdf=None,
              variantes_contexto=None):
    faixa = parse_faixa(texto, unidade) if texto else None
    variantes = variantes_explicitas if variantes_explicitas is not None else (
        parse_por_sexo(texto, unidade) if texto else [])
    return {
        "fonte_id": fonte_id,
        "fonte": fonte,
        "texto_original": texto,
        "pagina_pdf": pagina_pdf,
        "min": (faixa["min"] if faixa and not variantes else None) if min_explicito == "parse" else min_explicito,
        "max": (faixa["max"] if faixa and not variantes else None) if max_explicito == "parse" else max_explicito,
        "unidade": unidade,
        "variantes_por_sexo": variantes,
        # Variantes por sexo/fase do ciclo/menopausa/idade/horário
        # (lote Pujol): só governam com o contexto conhecido.
        "variantes_contexto": variantes_contexto or [],
        "contexto": contexto,
        "estado": "provisoria_governando" if governante else "candidata_aguardando_revisao",
        "governante_provisoria": governante,
        "escolha_provisoria_motivo": motivo,
    }


def governante_de(cand, estado="provisoria"):
    return {
        "min": cand["min"],
        "max": cand["max"],
        "unidade": cand["unidade"],
        "fonte": cand["fonte"],
        "fonte_id": cand["fonte_id"],
        "estado": estado,
        "rotulo": ROTULO_DECIDIDA if estado == "decidida" else ROTULO_PROVISORIA,
        "texto_original": cand["texto_original"],
        "contexto": cand["contexto"],
        "variantes_por_sexo": cand["variantes_por_sexo"],
        "variantes_contexto": cand.get("variantes_contexto", []),
        "escolha_provisoria_motivo": cand["escolha_provisoria_motivo"],
    }


def main():
    analise = json.loads((RAIZ / "data/marcadores.json").read_text())["marcadores"]
    catalogo = json.loads((RAIZ / "data/catalogo-marcadores.json").read_text())["exames"]
    livros = json.loads((FONTES / "livros-exames-candidatos.json").read_text())
    ryuza = json.loads((FONTES / "ryuza-valores-ideais-candidatos.json").read_text())
    sara = json.loads((FONTES / "sara-candidatos.json").read_text())
    conferencia = json.loads((FONTES / "referencia-normal-conferida.json").read_text())
    interpretacao = json.loads((FONTES / "interpretacao-marcadores.json").read_text())
    calixto = json.loads((FONTES / "calixto-lima-completo.json").read_text())
    gabriel = json.loads((FONTES / "gabriel-carvalho-valores-ideais.json").read_text())
    gabriel_por_id = {}
    for item in gabriel["itens"]:
        if item["marcador_id"]:
            gabriel_por_id.setdefault(item["marcador_id"], []).append(item)
    # Lote 1 do curso Gabriel de Carvalho (exames), aprovado pela
    # proprietária: painel intestinal, espécime hormonal, painéis
    # autoimunes e matriz por sistemas, em síntese própria.
    lote1 = json.loads((FONTES / "gabriel-curso-lote1-exames.json").read_text())
    lote1_por_id = {item["marcador_id"]: item for item in lote1["painel_intestinal"]}
    # Lote Pujol (aprovado após os lotes Gabriel): 3ª fonte
    # integrativa provisória + acréscimo hormonal por fase/idade.
    pujol = json.loads((FONTES / "pujol-valores-otimos-hormonais.json").read_text())
    pujol_por_id = {}
    for item in pujol["itens"]:
        pujol_por_id.setdefault(item["marcador_id"], []).append(item)
    especime_por_id = {item["marcador_id"]: item for item in lote1["especime_hormonal"]}
    interpretacao_por_id = {
        mid: item
        for grupo in interpretacao["grupos"].values()
        for mid, item in grupo.items()
    }

    entradas = {}
    ordem = []

    def nova_entrada(base, situacao):
        entrada = dict(base)
        entrada["situacao"] = situacao
        entrada["camadas"] = {
            "identidade": {
                "amostra": None,
                "contextos": [],
                "codigo_tuss": None,
                "frequencia": None,
                "resumo": None,
                "componentes_ids": [],
                "variantes_ligadas_ids": [],
                "origens": [situacao],
                "catalogo_ids_fundidos": [],
            },
            "referencia_normal_livros": [],
            "referencia_normal_conferida": None,
            "referencia_normal_estado": "pendente_de_conferencia",
            "integrativa": {"candidatas": [], "governante": None, "divergencias": []},
            "quartil": {
                "direcao": base.get("direcao_quartil"),
                "estado": base.get("direcao_quartil_status"),
                "origem": base.get("direcao_quartil_origem"),
            },
            "interpretacao": {"estado": "pendente_revisao", "resumo": None, "fontes": []},
            "calixto_lima": None,
            # Matriz da Nutrição Funcional (curso, módulo 1): sistemas
            # funcionais do marcador, para agrupar alterados.
            "matriz": {"sistemas": []},
            # Espécime hormonal (curso, módulo 3): soro/urina/saliva.
            "especime": None,
        }
        entrada["faixa_governante"] = None
        entradas[entrada["id"]] = entrada
        ordem.append(entrada["id"])
        return entrada

    for m in analise:
        nova_entrada(m, "analise_principal")

    # Catálogo: 1 ligação funde no marcador; várias = painel; 0 = expandido.
    catalogo_para_entrada = {}
    paineis = 0
    fundidos = 0
    for exame in catalogo:
        ligados = exame["marcadores_analise_ids"]
        if len(ligados) == 1 and ligados[0] in entradas:
            alvo = entradas[ligados[0]]
            catalogo_para_entrada[exame["id"]] = alvo["id"]
            fundidos += 1
            ident = alvo["camadas"]["identidade"]
            ident["catalogo_ids_fundidos"].append(exame["id"])
            ident["origens"].append("catalogo_hermes_pardini")
            ident["codigo_tuss"] = ident["codigo_tuss"] or exame["codigo_tuss"]
            ident["frequencia"] = ident["frequencia"] or exame["frequencia"]
            ident["resumo"] = ident["resumo"] or exame["resumo"]
            if norm(exame["nome"]) != norm(alvo["nome"]) and exame["nome"] not in alvo["sinonimos"]:
                alvo["sinonimos"].append(exame["nome"])
            for sin in exame["sinonimos"]:
                if sin not in alvo["sinonimos"]:
                    alvo["sinonimos"].append(sin)
            continue
        situacao = "painel" if len(ligados) > 1 else "catalogo_expandido"
        if situacao == "painel":
            paineis += 1
        entrada = nova_entrada(
            {
                "id": exame["id"],
                "nome": exame["nome"],
                "sinonimos": list(exame["sinonimos"]),
                "grupo": exame["grupo"],
                "unidade_padrao": "a confirmar no laudo",
                "tipo_resultado": "quantitativo",
                "referencia_relatorio": {
                    "texto": "Referência normal pendente de conferência",
                    "tipo": "texto",
                    "origem": "Catálogo Hermes Pardini/livros: faixa só utilizável após conferência na página ou no laudo.",
                },
                "faixa_laboratorial": None,
                "faixa_funcional": None,
                "capitulo_livro_vol1": None,
                "ativos_relacionados": [],
                "categorias_protocolos_relacionadas": [],
                "pendencias": list(exame["pendencias"]),
            },
            situacao,
        )
        ident = entrada["camadas"]["identidade"]
        ident["codigo_tuss"] = exame["codigo_tuss"]
        ident["frequencia"] = exame["frequencia"]
        ident["resumo"] = exame["resumo"]
        ident["componentes_ids"] = list(ligados)
        ident["origens"] = ["catalogo_hermes_pardini"]
        catalogo_para_entrada[exame["id"]] = entrada["id"]

    # Lote 1 do curso: identidades novas do painel intestinal e do
    # DHEA salivar entram lançáveis (catálogo expandido), ligadas ao
    # bloco intestino/fungos existente sem duplicar quem já existe.
    for item in lote1["painel_intestinal"]:
        if not item["novo"]:
            continue
        pendencias = []
        if item["tipo_resultado"] == "quantitativo" and not item["governavel"]:
            pendencias.append(
                "Conferir unidade/método do laudo: faixa do curso registrada como candidata, sem governar."
            )
        entrada = nova_entrada(
            {
                "id": item["marcador_id"],
                "nome": item["nome"],
                "sinonimos": list(item["sinonimos"]),
                "grupo": item["grupo"],
                "unidade_padrao": item["unidade_padrao"],
                "tipo_resultado": item["tipo_resultado"],
                "referencia_relatorio": {
                    "texto": item["ideal_texto"],
                    "tipo": "qualitativo" if item["tipo_resultado"] == "qualitativo" else "texto",
                    "origem": (
                        f"Curso Gabriel de Carvalho, módulo {item['modulo']}, pág. PDF "
                        f"{item['pagina_pdf']} (síntese própria): ideal/esperado do curso, "
                        "a confirmar contra a referência do laudo."
                    ),
                },
                "faixa_laboratorial": None,
                "faixa_funcional": None,
                "capitulo_livro_vol1": None,
                "ativos_relacionados": [],
                "categorias_protocolos_relacionadas": [],
                "pendencias": pendencias,
            },
            "catalogo_expandido",
        )
        ident = entrada["camadas"]["identidade"]
        ident["origens"] = ["gabriel_curso_lote1"]
        ident["amostra"] = item["amostra"]

    # Lote Pujol: identidades novas lançáveis (folato eritrocitário,
    # holotranscobalamina, saturação/TIBC, espécimes eritrocitários
    # e urinário), sem duplicar quem já existe.
    for item in pujol["itens"]:
        if not item["novo"]:
            continue
        novo = item["novo"]
        pendencias = []
        if not item["governavel"]:
            pendencias.append(
                "Conferir unidade/método do laudo: faixa da fonte Pujol registrada como candidata, sem governar."
            )
        entrada = nova_entrada(
            {
                "id": item["marcador_id"],
                "nome": novo["nome"],
                "sinonimos": list(novo["sinonimos"]),
                "grupo": novo["grupo"],
                "unidade_padrao": novo["unidade_padrao"],
                "tipo_resultado": "quantitativo",
                "referencia_relatorio": {
                    "texto": item["ideal_texto"],
                    "tipo": "texto",
                    "origem": (
                        f"{pujol['fonte']['titulo']}, pág. PDF {item['pagina_pdf']} "
                        "(síntese própria): valor ótimo da fonte, a confirmar contra a referência do laudo."
                    ),
                },
                "faixa_laboratorial": None,
                "faixa_funcional": None,
                "capitulo_livro_vol1": None,
                "ativos_relacionados": [],
                "categorias_protocolos_relacionadas": [],
                "pendencias": pendencias,
            },
            "catalogo_expandido",
        )
        ident = entrada["camadas"]["identidade"]
        ident["origens"] = ["pujol_valores_otimos_hormonais"]
        ident["amostra"] = novo["amostra"]

    # Índice por nome/sinônimo para casar livros e novos.
    def indice_nomes():
        indice = {}
        for entrada in entradas.values():
            for nome in [entrada["nome"], *entrada["sinonimos"]]:
                indice.setdefault(norm(nome), []).append(entrada["id"])
        return indice

    indice = indice_nomes()
    analise_ids = {m["id"] for m in analise}

    def resolver(nome, preferir_analise=None):
        candidatos = indice.get(norm(nome), [])
        if not candidatos:
            return None
        if preferir_analise is True:
            for cid in candidatos:
                if cid in analise_ids:
                    return cid
        if preferir_analise is False:
            for cid in candidatos:
                if cid not in analise_ids:
                    return cid
        # Identidade principal primeiro; painel por último.
        ordem_situacao = {"analise_principal": 0, "catalogo_expandido": 1, "novo_aguardando_decisao": 2, "painel": 3}
        return sorted(candidatos, key=lambda cid: ordem_situacao[entradas[cid]["situacao"]])[0]

    def registrar_livros(entrada, livros_do_marcador):
        for livro_id, dados in livros_do_marcador.items():
            faixas = []
            for texto in dados.get("faixas", []):
                conversao = None
                if livro_id == "caquet" and re.search(r"\b[gm]g?/l\b", texto, re.IGNORECASE):
                    conversao = {
                        "estado": "pendente_conferencia",
                        "valor_original": texto,
                        "valor_convertido": None,
                        "motivo": "Unidade europeia do Caquet: conversão só conferida, nunca automática.",
                    }
                faixas.append(
                    {
                        "texto_original": texto,
                        "estado": "candidata_extraida",
                        "utilizavel": False,
                        "conversao": conversao,
                    }
                )
            registro = {
                "fonte_id": livro_id,
                "fonte": LIVROS.get(livro_id, livro_id),
                "paginas_pdf": [p for p in dados.get("paginas", []) if p is not None],
                "faixas_candidatas": faixas,
                "estado": "candidata_extraida" if faixas else "presenca_sem_faixa_extraida",
                "utilizavel": False,
            }
            if registro not in entrada["camadas"]["referencia_normal_livros"]:
                entrada["camadas"]["referencia_normal_livros"].append(registro)

    presentes_livros = set()
    presentes_analise_livros = set()
    nao_casados = []
    for item in livros["marcadores"]:
        alvo_id = resolver(item["nome"], preferir_analise=item["status"] == "nos_92")
        if not alvo_id:
            nao_casados.append(item["nome"])
            continue
        entrada = entradas[alvo_id]
        presentes_livros.add(alvo_id)
        if item["status"] == "nos_92":
            presentes_analise_livros.add(alvo_id)
        if norm(item["nome"]) != norm(entrada["nome"]) and item["nome"] not in entrada["sinonimos"]:
            entrada["sinonimos"].append(item["nome"])
        registrar_livros(entrada, item["livros"])
        if "livros_exames" not in entrada["camadas"]["identidade"]["origens"]:
            entrada["camadas"]["identidade"]["origens"].append("livros_exames")

    # 41 novos: sinônimo funde como nome alternativo; candidato vira
    # entrada aguardando decisão dela (não lança nem reconhece ainda).
    # Sinônimos cujo alvo no catálogo tem nome composto/variante:
    # mapa manual conferido, sem fusão forçada de amostra/método.
    mapa_sinonimos = {
        "Apolipoproteína AI": ["cat-apolipoproteina-a-1-e-apolipoproteina-b"],
        "Bicarbonatos": ["cat-reserva-alcalina-bicarbonato"],
        "Catecolaminas": ["cat-catecolaminas-plasmaticas-fracoes"],
        "Gonadotrofina coriônica humana": ["cat-hcg-beta"],
        "Imunoglobulina IgM": ["cat-imunoglobulinas-iga-igg-igm-sangue"],
        "Paratormônio": ["cat-paratormonio-intacto-pth"],
        "Somatotrofina": ["cat-hormonio-do-crescimento-gh"],
    }
    novos_classificados = []
    for item in livros["novos"]:
        status = item["status"]
        if status.startswith("sinonimo_de:") and item["nome"] != "Calcitriol":
            alvo_nome = re.sub(r"\s*\([^)]*\)\s*$", "", status.split(":", 1)[1]).strip()
            alvos = [a for a in mapa_sinonimos.get(item["nome"], []) if a in entradas]
            for parte in ([] if alvos else alvo_nome.split("/")):
                alvo_id = resolver(parte.strip())
                if alvo_id and alvo_id not in alvos:
                    alvos.append(alvo_id)
            for alvo_id in alvos:
                entrada = entradas[alvo_id]
                if item["nome"] not in entrada["sinonimos"]:
                    entrada["sinonimos"].append(item["nome"])
                registrar_livros(entrada, item["livros"])
                presentes_livros.add(alvo_id)
            if len(alvos) > 1:
                for alvo_id in alvos:
                    entradas[alvo_id]["camadas"]["identidade"]["variantes_ligadas_ids"] = [
                        outro for outro in alvos if outro != alvo_id
                    ]
            novos_classificados.append(
                {"nome": item["nome"], "classificacao": "sinonimo", "alvo_ids": alvos,
                 "pendencia": "Conferir amostra/método antes de tratar como sinônimo definitivo." if len(alvos) > 1 else None}
            )
        else:
            novo_id = f"novo-{slug(item['nome'])}"
            grupo = "Hormônios" if "hormonios" in item["livros"] else "Exames expandidos"
            entrada = nova_entrada(
                {
                    "id": novo_id,
                    "nome": item["nome"],
                    "sinonimos": [],
                    "grupo": grupo,
                    "unidade_padrao": "a confirmar no laudo",
                    "tipo_resultado": "quantitativo",
                    "referencia_relatorio": {
                        "texto": "Referência normal pendente de conferência",
                        "tipo": "texto",
                        "origem": "Nome encontrado nos livros; aguardando decisão de entrada no banco.",
                    },
                    "faixa_laboratorial": None,
                    "faixa_funcional": None,
                    "capitulo_livro_vol1": None,
                    "ativos_relacionados": [],
                    "categorias_protocolos_relacionadas": [],
                    "pendencias": ["Novo aguardando sua decisão: promover, manter no catálogo ou descartar."],
                },
                "novo_aguardando_decisao",
            )
            entrada["camadas"]["identidade"]["origens"] = ["livros_exames"]
            registrar_livros(entrada, item["livros"])
            presentes_livros.add(novo_id)
            novos_classificados.append(
                {"nome": item["nome"], "classificacao": "candidato_novo", "alvo_ids": [novo_id], "pendencia": None}
            )
            indice = indice_nomes()

    # Divergência de referência normal entre livros: visível, sem escolha.
    for entrada in entradas.values():
        textos = {
            faixa["texto_original"]
            for livro in entrada["camadas"]["referencia_normal_livros"]
            for faixa in livro["faixas_candidatas"]
        }
        if len(textos) > 1:
            entrada["camadas"]["referencia_normal_estado"] = "divergente_entre_livros_pendente_conferencia"
        elif textos:
            entrada["camadas"]["referencia_normal_estado"] = "candidata_pendente_conferencia"
        elif entrada["camadas"]["referencia_normal_livros"]:
            entrada["camadas"]["referencia_normal_estado"] = "presenca_sem_faixa_extraida"

    # --- Referência normal conferida na página (83 dos 92) ---
    for mid, conf in conferencia["marcadores"].items():
        if mid not in entradas:
            continue
        cam = entradas[mid]["camadas"]
        cam["referencia_normal_conferida"] = conf
        utilizaveis = [f for f in conf["faixas_conferidas"] if f["utilizavel"]]
        if utilizaveis:
            cam["referencia_normal_estado"] = (
                "conferida_utilizavel_com_divergencias" if conf.get("divergencias")
                else "conferida_utilizavel"
            )
        else:
            cam["referencia_normal_estado"] = "conferida_sem_faixa_utilizavel_pendente"

    # --- Interpretação alto/baixo em síntese própria (92/92) ---
    for mid, item in interpretacao_por_id.items():
        if mid not in entradas:
            continue
        interp = entradas[mid]["camadas"]["interpretacao"]
        interp["estado"] = "aguardando_revisao"
        interp["resumo"] = item["o_que_avalia"]
        interp["texto"] = item

    # --- Calixto-Lima obra completa (Drive, escaneado) ---
    # Referência normal candidata e padrões em síntese própria, só na
    # ficha técnica: não governa, não troca decidida/provisória e
    # nunca aparece no relatório baixado.
    calixto_marcadores = set()
    for padrao in calixto["padroes"]:
        for mid in padrao["marcadores"]:
            if mid not in entradas:
                continue
            calixto_marcadores.add(mid)
            cam = entradas[mid]["camadas"]
            if cam["calixto_lima"] is None:
                cam["calixto_lima"] = {
                    "fonte_id": calixto["fonte"]["id"],
                    "fonte": calixto["fonte"]["titulo"],
                    "estado": calixto["fonte"]["estado"],
                    "metodo": calixto["fonte"]["metodo"],
                    "regra": calixto["fonte"]["regra"],
                    "padroes": [],
                    "referencia_normal": [],
                    "divergencias": [],
                    "anexos": calixto["anexos"],
                }
            cam["calixto_lima"]["padroes"].append({
                "id": padrao["id"], "titulo": padrao["titulo"],
                "localizacao": padrao["localizacao"],
                "leitura": padrao["leitura"], "cuidados": padrao["cuidados"],
            })
            uso = f"{padrao['titulo']}: {padrao['leitura']} Cuidados: {padrao['cuidados']}"
            fontes_interp = cam["interpretacao"]["fontes"]
            if not any(f["fonte_id"] == calixto["fonte"]["id"] and f["uso"] == uso for f in fontes_interp):
                fontes_interp.append({"fonte_id": calixto["fonte"]["id"], "fonte": calixto["fonte"]["titulo"], "uso": uso})
    for ref in calixto["referencia_normal"]:
        mid = ref["marcador_id"]
        if mid not in entradas or entradas[mid]["camadas"]["calixto_lima"] is None:
            continue
        entradas[mid]["camadas"]["calixto_lima"]["referencia_normal"].append(ref)
        registro = {
            "fonte_id": calixto["fonte"]["id"],
            "fonte": calixto["fonte"]["titulo"],
            "paginas_pdf": [ref["pagina_pdf"]] if ref["pagina_pdf"] else [],
            "faixas_candidatas": [{
                "texto_original": ref["texto_original"], "estado": ref["estado"],
                "utilizavel": ref["utilizavel"], "conversao": None,
            }],
            "estado": ref["estado"], "utilizavel": ref["utilizavel"],
        }
        livros_ref = entradas[mid]["camadas"]["referencia_normal_livros"]
        if registro not in livros_ref:
            livros_ref.append(registro)
    for div in calixto["divergencias"]:
        for mid in div["marcadores"]:
            if mid in entradas and entradas[mid]["camadas"]["calixto_lima"] is not None:
                entradas[mid]["camadas"]["calixto_lima"]["divergencias"].append(
                    {"titulo": div["titulo"], "detalhe": div["detalhe"]})
    for mid in calixto_marcadores:
        ident = entradas[mid]["camadas"]["identidade"]
        if "calixto_lima_completo" not in ident["origens"]:
            ident["origens"].append("calixto_lima_completo")

    # --- Base integrativa provisória governando com rótulo ---
    # Ryuza livro (hemograma) tem prioridade provisória sobre a tabela;
    # divergência continua registrada nas candidatas.
    livro_hemograma = {
        "hemacias": "H 4,5–5,9; M 4,0–5,0 milhões/mm³",
        "hemoglobina": "H 14–16; M 12,5–15,5 g/dL",
        "hematocrito": "H 42–48%; M 38,5–46%",
        "vcm": "85–95 fL",
        "hcm": "27–33 pg",
        "rdw": "<13%",
        "leucocitos": "3.600–6.000/mm³",
        "linfocitos": "25–35%",
        "eosinofilos": "1–2%",
        "plaquetas": "150.000–250.000/mm³",
    }
    tabela = {c["id"]: c for c in ryuza["candidatos_adulto"]}
    sara_hemograma = {
        "hemoglobina": "M 13,5–15,5; H 14–16 g/dL",
        "hematocrito": "M 39–46%; H 42–48%",
        "vcm": "88–92 fL",
        "hcm": "M 28–32 pg; H 27–33 pg",
        "chcm": "M 32–35 g/dL; H 31–35 g/dL",
        "rdw": "H 11,5–13%",
        "plaquetas": "M 180.000–300.000/mm³; H 250.000–300.000/mm³",
        "leucocitos": "4.000–6.500/mm³",
        "monocitos": "3–8%",
        "basofilos": "<0,5%",
    }
    # SARA hemograma usa M/H invertido no texto original (M=mulher);
    # normaliza para o padrão H/M das demais fontes sem mudar valores.
    def sara_para_hm(texto):
        m = re.search(r"M\s+([^;]+);\s*H\s+(.+)", texto)
        return f"H {m.group(2)}; M {m.group(1)}" if m else texto

    for marcador_id, entrada in entradas.items():
        if (
            marcador_id not in analise_ids
            and marcador_id not in gabriel_por_id
            and marcador_id not in lote1_por_id
            and marcador_id not in especime_por_id
            and marcador_id not in pujol_por_id
        ):
            continue
        unidade = entrada["unidade_padrao"]
        candidatas = []
        governante = None

        if entrada.get("faixa_funcional"):
            f = entrada["faixa_funcional"]
            governante = {
                "min": f["min"], "max": f["max"], "unidade": f["unidade"],
                "fonte": f["fonte"], "fonte_id": "decisao_proprietaria",
                "estado": "decidida", "rotulo": ROTULO_DECIDIDA,
                "texto_original": f"{f['min']}–{f['max']} {f['unidade']}",
                "contexto": "", "variantes_por_sexo": [], "variantes_contexto": [],
                "escolha_provisoria_motivo": "Faixa já decidida pela proprietária; manda acima de qualquer provisória.",
            }

        if marcador_id in livro_hemograma:
            # Plaquetas (correção 30/12/2026, apontada pela
            # proprietária): o livro diz 150–250 mil, mas a tabela
            # da própria Ryuza, Gabriel de Carvalho e SARA (teto)
            # convergem em 250–300 mil. O livro fica candidata com
            # divergência visível; governa o consenso integrativo.
            livro_nao_governa = marcador_id == "plaquetas"
            cand = candidata(
                "ryuza_livro_vol1", "Ryuza Gonçalves — Exames Laboratoriais, vol. 1 (hemograma)",
                livro_hemograma[marcador_id], unidade,
                governante=governante is None and not livro_nao_governa,
                motivo=(
                    "Não governa: diverge do consenso integrativo de plaquetas "
                    "(tabela Ryuza, Gabriel de Carvalho e SARA em 250.000–300.000/mm³); "
                    "fica candidata com divergência visível na técnica."
                    if livro_nao_governa else
                    "Escolha provisória declarada: livro da Ryuza antes da tabela/SARA no hemograma; trocável na sua revisão."
                ),
            )
            candidatas.append(cand)
            if governante is None and not livro_nao_governa and (cand["min"] is not None or cand["max"] is not None or cand["variantes_por_sexo"]):
                governante = governante_de(cand)

        if marcador_id in tabela:
            item = tabela[marcador_id]
            # Unidade incompatível/ambígua não governa: fica candidata.
            incompativel = marcador_id in {"t3-total", "cortisol-basal", "insulina-basal", "albumina"}
            cand = candidata(
                "ryuza_tabela_adulta", "Ryuza Gonçalves — tabela adulta de valores ideais",
                item["ideal_candidato"], unidade, contexto=item.get("contexto", ""),
                governante=False,
                # "sérico >96 até 115": piso e teto explícitos no texto.
                min_explicito=96 if marcador_id == "zinco" else "parse",
                max_explicito=115 if marcador_id == "zinco" else "parse",
            )
            if governante is None and not incompativel and (
                cand["min"] is not None or cand["max"] is not None or cand["variantes_por_sexo"]
            ):
                cand["governante_provisoria"] = True
                cand["estado"] = "provisoria_governando"
                cand["escolha_provisoria_motivo"] = (
                    "Escolha provisória declarada: tabela adulta da Ryuza como base integrativa "
                    "inicial; trocável na sua revisão grupo a grupo."
                )
                governante = governante_de(cand)
            elif incompativel:
                cand["contexto"] = (cand["contexto"] + " Unidade/valor ambíguo: não governa até conferência.").strip()
            candidatas.append(cand)

        if marcador_id in sara_hemograma:
            cand = candidata(
                "sara_health", "SARA Health — faixas funcionais (dez/2026, sem referência por marcador)",
                sara_para_hm(sara_hemograma[marcador_id]), unidade,
                contexto="Conferir unidade/espécime; material de plataforma.",
            )
            candidatas.append(cand)
        if marcador_id == "vitamina-d3-25-hidroxi":
            candidatas.append(candidata(
                "sara_health", "SARA Health — faixas funcionais (dez/2026)",
                ">50 ng/mL", unidade, contexto="Sem teto; não substitui a faixa decidida 50–70.",
            ))

        for ped in ryuza["candidatos_pediatrico_contexto_separado"]:
            if ped["id"] == marcador_id:
                candidatas.append(candidata(
                    "ryuza_pediatrico", "Ryuza Gonçalves — guia pediátrico (contexto separado)",
                    "; ".join(f"{k}: {v}" for k, v in ped["faixas_por_idade"].items()),
                    unidade, contexto="Só criança/adolescente; nunca governa leitura adulta.",
                ))

        # Gabriel de Carvalho — curso, lote 1 (painel intestinal):
        # governa rotulada onde a unidade é clara e não há
        # governante; unidade ausente/qualitativo fica candidata.
        item_lote1 = lote1_por_id.get(marcador_id)
        if item_lote1:
            cand = candidata(
                lote1["fonte"]["id"], lote1["fonte"]["titulo"],
                item_lote1["ideal_texto"], item_lote1["unidade"] or unidade,
                contexto=item_lote1["contexto"], governante=False,
                min_explicito=item_lote1["min"], max_explicito=item_lote1["max"],
                variantes_explicitas=[], pagina_pdf=item_lote1["pagina_pdf"],
            )
            numerica = cand["min"] is not None or cand["max"] is not None
            if governante is None and item_lote1["governavel"] and numerica:
                cand["governante_provisoria"] = True
                cand["estado"] = "provisoria_governando"
                cand["escolha_provisoria_motivo"] = (
                    "Escolha provisória declarada: painel intestinal do curso Gabriel de "
                    f"Carvalho (módulo {item_lote1['modulo']}, pág. PDF {item_lote1['pagina_pdf']}) "
                    "é a integrativa deste marcador; governa rotulada e trocável na sua revisão."
                )
                governante = governante_de(cand)
            candidatas.append(cand)

        # Espécime hormonal do curso: limiares registrados como
        # candidata na técnica, sem governar leitura automática.
        especime = especime_por_id.get(marcador_id)
        if especime and especime.get("faixa_candidata"):
            faixa = especime["faixa_candidata"]
            candidatas.append(candidata(
                lote1["fonte"]["id"], lote1["fonte"]["titulo"],
                faixa["ideal_texto"], faixa["unidade"] or unidade,
                contexto=faixa["contexto"], governante=False,
                min_explicito=faixa["min"], max_explicito=faixa["max"],
                variantes_explicitas=[], pagina_pdf=especime["pagina_pdf"],
            ))

        # Gabriel de Carvalho — tabela de valores ideais (integrativa):
        # governa rotulada onde é a única integrativa utilizável; onde
        # já há provisória/decidida, candidata com divergência visível.
        for item in gabriel_por_id.get(marcador_id, []):
            cand = candidata(
                gabriel["fonte"]["id"], gabriel["fonte"]["titulo"],
                item["ideal_texto"], item["unidade"] or unidade,
                contexto=item["contexto"], governante=False,
                min_explicito=item["min"], max_explicito=item["max"],
                variantes_explicitas=item["variantes_por_sexo"],
                pagina_pdf=item["pagina_pdf"],
            )
            numerica = cand["min"] is not None or cand["max"] is not None or cand["variantes_por_sexo"]
            if governante is None and item["governavel"] and numerica:
                cand["governante_provisoria"] = True
                cand["estado"] = "provisoria_governando"
                cand["escolha_provisoria_motivo"] = (
                    "Escolha provisória declarada: Gabriel de Carvalho é a única integrativa "
                    "utilizável deste marcador; governa rotulada e trocável na sua revisão."
                )
                governante = governante_de(cand)
            candidatas.append(cand)

        # Pujol — valores ótimos + hormônios (3ª fonte integrativa):
        # governa rotulada onde é a melhor/única utilizável; onde já
        # há governante, candidata (confirmação ou divergência
        # visível); unidade ambígua/método/risco não governa.
        for item in pujol_por_id.get(marcador_id, []):
            cand = candidata(
                pujol["fonte"]["id"], pujol["fonte"]["titulo"],
                item["ideal_texto"], item["unidade"] or unidade,
                contexto=item["contexto"], governante=False,
                min_explicito=item["min"], max_explicito=item["max"],
                variantes_explicitas=item["variantes_por_sexo"],
                variantes_contexto=item["variantes_contexto"],
                pagina_pdf=item["pagina_pdf"],
            )
            numerica = (
                cand["min"] is not None or cand["max"] is not None
                or cand["variantes_por_sexo"] or cand["variantes_contexto"]
            )
            if governante is None and item["governavel"] and numerica:
                cand["governante_provisoria"] = True
                cand["estado"] = "provisoria_governando"
                cand["escolha_provisoria_motivo"] = (
                    "Escolha provisória declarada: Pujol é a integrativa utilizável "
                    "deste marcador (3ª fonte, aprovada pela proprietária); governa "
                    "rotulada e trocável na sua revisão."
                    + (" Faixa por contexto (sexo/fase do ciclo/menopausa/idade/horário): "
                       "só governa com o contexto conhecido na leitura."
                       if cand["variantes_contexto"] else "")
                )
                governante = governante_de(cand)
            candidatas.append(cand)
        # Candidatos do Gabriel que ganharam identidade neste lote
        # (saturação, TIBC, holotranscobalamina): segunda fonte
        # registrada na mesma ficha, sem apagar o histórico.
        mapa_gabriel_novo = {
            "saturacao-transferrina": "Saturação de transferrina",
            "capacidade-ligacao-ferro-tibc": "TIBC (capacidade total de ligação de ferro)",
            "holotranscobalamina": "Holotranscobalamina",
        }
        if marcador_id in mapa_gabriel_novo:
            for item in gabriel["itens"]:
                if not item["marcador_id"] and item["nome"] == mapa_gabriel_novo[marcador_id]:
                    candidatas.append(candidata(
                        gabriel["fonte"]["id"], gabriel["fonte"]["titulo"],
                        item["ideal_texto"], item["unidade"] or unidade,
                        contexto="Candidato do Gabriel que ganhou identidade no lote Pujol: segunda fonte, divergência visível.",
                        governante=False,
                        min_explicito=item["min"], max_explicito=item["max"],
                        variantes_explicitas=item["variantes_por_sexo"],
                        pagina_pdf=item["pagina_pdf"],
                    ))

        # Gabriel de Carvalho (slides): olhar de interpretação.
        if any(l["fonte_id"] == "gabriel-carvalho" for l in entrada["camadas"]["referencia_normal_livros"]):
            entrada["camadas"]["interpretacao"]["fontes"].append(
                {"fonte_id": "gabriel-carvalho", "fonte": LIVROS["gabriel-carvalho"],
                 "uso": "Olhar funcional/integrado e padrões de leitura; não é faixa numérica."}
            )

        divergencias = []
        def assinatura(c):
            if c.get("variantes_contexto"):
                return tuple(sorted(
                    (v["rotulo"], v["min"], v["max"]) for v in c["variantes_contexto"]))
            if c["variantes_por_sexo"]:
                return tuple(sorted((v["sexo"], v["min"], v["max"]) for v in c["variantes_por_sexo"]))
            if c["min"] is not None or c["max"] is not None:
                return (c["min"], c["max"])
            return None
        numericas = [c for c in candidatas if c["fonte_id"] != "ryuza_pediatrico" and assinatura(c) is not None]
        if len({assinatura(c) for c in numericas}) > 1 and len({c["fonte_id"] for c in numericas}) > 1:
            divergencias.append(
                "Fontes integrativas divergem: " +
                " × ".join(f"{c['fonte'].split(' — ')[0]}: {c['texto_original']}" for c in numericas) +
                ". A provisória governando está rotulada e é trocável na sua revisão."
            )
        if item_lote1 and item_lote1.get("divergencia"):
            divergencias.append(item_lote1["divergencia"])
        for item in pujol_por_id.get(marcador_id, []):
            if item.get("divergencia_interna"):
                divergencias.append(item["divergencia_interna"])
        entrada["camadas"]["integrativa"] = {
            "candidatas": candidatas,
            "governante": governante,
            "divergencias": divergencias,
        }
        entrada["faixa_governante"] = governante

    # --- Lote 1: interpretação, amostra, espécime e matriz ---
    for item in lote1["painel_intestinal"]:
        entrada = entradas.get(item["marcador_id"])
        if not entrada:
            continue
        ident = entrada["camadas"]["identidade"]
        if "gabriel_curso_lote1" not in ident["origens"]:
            ident["origens"].append("gabriel_curso_lote1")
        ident["amostra"] = ident["amostra"] or item["amostra"]
        for sin in item["sinonimos"]:
            if sin not in entrada["sinonimos"]:
                entrada["sinonimos"].append(sin)
        interp = entrada["camadas"]["interpretacao"]
        uso = (
            f"Painel intestinal do curso (módulo {item['modulo']}, pág. PDF "
            f"{item['pagina_pdf']}): {item['interpretacao']['o_que_avalia']}"
        )
        if not any(f["fonte_id"] == lote1["fonte"]["id"] for f in interp["fontes"]):
            interp["fontes"].append(
                {"fonte_id": lote1["fonte"]["id"], "fonte": lote1["fonte"]["titulo"], "uso": uso}
            )
        if not interp.get("texto"):
            interp["estado"] = "aguardando_revisao"
            interp["resumo"] = item["interpretacao"]["o_que_avalia"]
            interp["texto"] = item["interpretacao"]
    # Bloco intestino/fungos já existente ligado ao painel, sem
    # faixa inventada para qualitativo.
    for mid in (
        "anticorpos-iga-anti-helicobacter-pylori", "helicobacter-pylori-igg",
        "anticorpos-igm-anti-candida-albicans", "candida-albicans-iga-anticorpos-anti",
        "candida-albicans-igg-anticorpos-anti", "titulo-igm-anti-candida-albicans",
        "indican-pesquisa", "pesquisa-de-fungos", "sangue-oculto-pesquisa",
    ):
        entrada = entradas.get(mid)
        if not entrada:
            continue
        interp = entrada["camadas"]["interpretacao"]
        if not any(f["fonte_id"] == lote1["fonte"]["id"] for f in interp["fontes"]):
            interp["fontes"].append({
                "fonte_id": lote1["fonte"]["id"], "fonte": lote1["fonte"]["titulo"],
                "uso": "Bloco intestino/fungos ligado ao painel intestinal do curso (módulo 3, págs. PDF 21–26): ler junto de zonulina, IgA secretora, pH fecal e coprológico; sem faixa nova para este marcador.",
            })
    for item in lote1["especime_hormonal"]:
        entrada = entradas.get(item["marcador_id"])
        if not entrada:
            continue
        entrada["camadas"]["especime"] = {
            "fonte_id": lote1["fonte"]["id"], "fonte": lote1["fonte"]["titulo"],
            "amostra": item["amostra"], "orientacao": item["orientacao"],
            "modulo": item["modulo"], "pagina_pdf": item["pagina_pdf"],
        }
        ident = entrada["camadas"]["identidade"]
        ident["amostra"] = ident["amostra"] or item["amostra"]
        if item["orientacao"] not in ident["contextos"]:
            ident["contextos"].append(item["orientacao"])
    geral = lote1["especime_geral"]
    for mid in geral["marcadores_soro_ids"]:
        entrada = entradas.get(mid)
        if entrada and entrada["camadas"]["especime"] is None:
            entrada["camadas"]["especime"] = {
                "fonte_id": lote1["fonte"]["id"], "fonte": lote1["fonte"]["titulo"],
                "amostra": "soro", "orientacao": geral["soro"],
                "modulo": geral["modulo"], "pagina_pdf": geral["pagina_pdf"],
            }
    for sistema in lote1["matriz_sistemas"]:
        for mid in sistema["marcadores_ids"]:
            entrada = entradas.get(mid)
            if entrada and sistema["id"] not in entrada["camadas"]["matriz"]["sistemas"]:
                entrada["camadas"]["matriz"]["sistemas"].append(sistema["id"])

    # Lote Pujol: notas clínicas curtas na interpretação (síntese
    # própria), origem registrada e unidade/amostra definidas onde
    # o catálogo ainda dizia "a confirmar no laudo".
    for item in pujol["itens"]:
        entrada = entradas.get(item["marcador_id"])
        if not entrada:
            continue
        ident = entrada["camadas"]["identidade"]
        if "pujol_valores_otimos_hormonais" not in ident["origens"]:
            ident["origens"].append("pujol_valores_otimos_hormonais")
        if item.get("amostra"):
            ident["amostra"] = ident["amostra"] or item["amostra"]
        if item.get("unidade_padrao_definir") and entrada["unidade_padrao"] == "a confirmar no laudo":
            entrada["unidade_padrao"] = item["unidade_padrao_definir"]
        if item.get("nota_clinica"):
            fontes_interp = entrada["camadas"]["interpretacao"]["fontes"]
            if not any(f["fonte_id"] == pujol["fonte"]["id"] and f["uso"] == item["nota_clinica"]
                       for f in fontes_interp):
                fontes_interp.append({
                    "fonte_id": pujol["fonte"]["id"],
                    "fonte": pujol["fonte"]["titulo"],
                    "uso": item["nota_clinica"],
                })

    sem_cobertura = [m["nome"] for m in analise if m["id"] not in presentes_analise_livros]
    for m in analise:
        if m["id"] not in presentes_analise_livros and m["id"] not in calixto_marcadores:
            pend = "Sem cobertura nos 14 livros enviados: referência normal segue pendente de outra fonte."
            if pend not in entradas[m["id"]]["pendencias"]:
                entradas[m["id"]]["pendencias"].append(pend)

    lista = [entradas[i] for i in ordem]
    contagens = {
        "analise_principal": sum(1 for e in lista if e["situacao"] == "analise_principal"),
        "catalogo_expandido": sum(1 for e in lista if e["situacao"] == "catalogo_expandido"),
        "painel": sum(1 for e in lista if e["situacao"] == "painel"),
        "novo_aguardando_decisao": sum(1 for e in lista if e["situacao"] == "novo_aguardando_decisao"),
        "total_identidades": len(lista),
        "catalogo_original": len(catalogo),
        "catalogo_fundido_em_marcador": fundidos,
        "livros_marcadores_encontrados": livros["total_marcadores_encontrados"],
        "livros_dos_92": livros["dos_92_encontrados"],
        "livros_do_catalogo": livros["do_catalogo_encontrados"],
        "novos_sinonimos": sum(1 for n in novos_classificados if n["classificacao"] == "sinonimo"),
        "novos_candidatos": sum(1 for n in novos_classificados if n["classificacao"] == "candidato_novo"),
        "sem_cobertura_livros_92": sem_cobertura,
        "nao_casados_livros": nao_casados,
        "com_faixa_governante": sum(1 for e in lista if e["faixa_governante"]),
        "com_provisoria_governando": sum(
            1 for e in lista if e["faixa_governante"] and e["faixa_governante"]["estado"] == "provisoria"
        ),
        "com_faixa_decidida": sum(
            1 for e in lista if e["faixa_governante"] and e["faixa_governante"]["estado"] == "decidida"
        ),
        "referencia_normal_utilizavel": sum(
            1 for e in lista
            if e["camadas"].get("referencia_normal_conferida")
            and any(f["utilizavel"] for f in e["camadas"]["referencia_normal_conferida"]["faixas_conferidas"])
        ),
        "referencia_normal_conferida_83": len(conferencia["marcadores"]),
        "referencia_normal_pendente_unidade_padrao": sum(
            1 for c in conferencia["marcadores"].values()
            if not any(f["utilizavel"] for f in c["faixas_conferidas"])
        ),
        "interpretacao_92": len(interpretacao_por_id),
        "calixto_completo_marcadores": len(calixto_marcadores),
        "calixto_completo_padroes": len(calixto["padroes"]),
        "calixto_completo_divergencias": len(calixto["divergencias"]),
        "calixto_complementares_candidatos": len(calixto["complementares_candidatos"]),
        "gabriel_itens": len(gabriel["itens"]),
        "gabriel_dos_92": len({i["marcador_id"] for i in gabriel["itens"]
                               if i["marcador_id"] in analise_ids}),
        "gabriel_catalogo_itens": sum(1 for i in gabriel["itens"]
                                      if i["marcador_id"] and i["marcador_id"] not in analise_ids),
        "gabriel_novos_sem_identidade": sum(1 for i in gabriel["itens"] if not i["marcador_id"]),
        "gabriel_razoes": len(gabriel["razoes"]),
        "gabriel_governando": sum(
            1 for e in lista if e["faixa_governante"]
            and e["faixa_governante"]["fonte_id"] == gabriel["fonte"]["id"]),
        "referencia_normal_candidata": sum(
            1 for e in lista if e["camadas"]["referencia_normal_estado"].startswith(("candidata", "divergente"))
        ),
        "gabriel_curso_lote1_itens": len(lote1["painel_intestinal"]),
        "gabriel_curso_lote1_novos": sum(1 for i in lote1["painel_intestinal"] if i["novo"]),
        "gabriel_curso_lote1_governando": sum(
            1 for e in lista if e["faixa_governante"]
            and e["faixa_governante"]["fonte_id"] == lote1["fonte"]["id"]),
        "gabriel_curso_lote1_candidatas_sem_governar": sum(
            1 for i in lote1["painel_intestinal"] if not i["governavel"]),
        "matriz_sistemas": len(lote1["matriz_sistemas"]),
        "matriz_marcadores_classificados": sum(
            1 for e in lista if e["camadas"]["matriz"]["sistemas"]),
        "paineis_autoimunes": len(lote1["paineis_autoimunes"]),
        "especime_hormonal_marcadores": sum(
            1 for e in lista if e["camadas"]["especime"]),
        "pujol_itens": len(pujol["itens"]),
        "pujol_valores_otimos_itens": sum(
            1 for i in pujol["itens"] if i["documento"] == "valores_otimos"),
        "pujol_hormonais_itens": sum(
            1 for i in pujol["itens"] if i["documento"] == "exames_hormonais"),
        "pujol_novos": sum(1 for i in pujol["itens"] if i["novo"]),
        "pujol_governando": sum(
            1 for e in lista if e["faixa_governante"]
            and e["faixa_governante"]["fonte_id"] == pujol["fonte"]["id"]),
        "pujol_confirmacoes": sum(
            1 for i in pujol["itens"] if i["relacao_governante"] == "confirma"),
        "pujol_candidatas_sem_governar": sum(
            1 for i in pujol["itens"] if not i["governavel"]),
        "pujol_divergencias_internas": sum(
            1 for i in pujol["itens"] if i.get("divergencia_interna")),
        "pujol_nao_importados_doc2": len(pujol["nao_importados_doc2"]),
    }

    dados = {
        "descricao": (
            "Banco de marcadores em camadas: identidade única fundindo 92 de análise, "
            "catálogo de 831, presença nos 14 livros e 41 nomes novos. Referência normal "
            "de livro é candidata até conferência na página; integrativa conhecida é "
            "provisória governando com rótulo, exceto faixa já decidida pela proprietária."
        ),
        "gerado_por": "scripts/gerar-banco-marcadores-camadas.py",
        "contagens": contagens,
        "fontes": [
            {"id": "decisao_proprietaria", "titulo": "Decisão clínica da proprietária", "tipo": "integrativa_decidida", "versao": 1, "estado": "vigente"},
            {"id": "ryuza_livro_vol1", "titulo": "Ryuza Gonçalves — Exames Laboratoriais, vol. 1", "tipo": "integrativa", "versao": 1, "estado": "provisoria_governando_com_rotulo"},
            {"id": "ryuza_tabela_adulta", "titulo": "Ryuza Gonçalves — tabela adulta de valores ideais", "tipo": "integrativa", "versao": 1, "estado": "provisoria_governando_com_rotulo"},
            {"id": "ryuza_pediatrico", "titulo": "Ryuza Gonçalves — guia pediátrico", "tipo": "integrativa_contexto_separado", "versao": 1, "estado": "candidata"},
            {"id": "sara_health", "titulo": "SARA Health — faixas funcionais (dez/2026)", "tipo": "integrativa", "versao": 1, "estado": "candidata_divergencia_visivel"},
            {"id": "gabriel-carvalho", "titulo": LIVROS["gabriel-carvalho"], "tipo": "interpretacao", "versao": 1, "estado": "candidata"},
            {"id": gabriel["fonte"]["id"], "titulo": gabriel["fonte"]["titulo"], "tipo": "integrativa", "versao": 1, "estado": "provisoria_governando_com_rotulo"},
            {"id": lote1["fonte"]["id"], "titulo": lote1["fonte"]["titulo"], "tipo": lote1["fonte"]["tipo"], "versao": 1, "estado": lote1["fonte"]["estado"]},
            {"id": pujol["fonte"]["id"], "titulo": pujol["fonte"]["titulo"], "tipo": pujol["fonte"]["tipo"], "versao": 1, "estado": pujol["fonte"]["estado"]},
            {"id": calixto["fonte"]["id"], "titulo": calixto["fonte"]["titulo"], "tipo": calixto["fonte"]["tipo"], "versao": 1, "estado": calixto["fonte"]["estado"]},
            *[
                {"id": livro_id, "titulo": titulo, "tipo": "referencia_normal_livro", "versao": 1,
                 "estado": "candidata_pendente_conferencia"}
                for livro_id, titulo in LIVROS.items()
            ],
            {"id": "hermes_pardini_2015_2016", "titulo": "Manual de Exames Hermes Pardini 2015/2016", "tipo": "catalogo", "versao": 1, "estado": "vigente"},
        ],
        "novos_classificados": novos_classificados,
        "calixto_complementares_candidatos": calixto["complementares_candidatos"],
        "gabriel_novos_candidatos": [i for i in gabriel["itens"] if not i["marcador_id"]],
        "gabriel_razoes": gabriel["razoes"],
        "matriz_sistemas": lote1["matriz_sistemas"],
        "paineis_autoimunes": lote1["paineis_autoimunes"],
        "especime_hormonal": lote1["especime_hormonal"],
        "especime_geral": lote1["especime_geral"],
        "gabriel_curso_razoes_candidatas": lote1["razoes_candidatas"],
        "pujol_razoes": pujol["razoes"],
        "pujol_nao_importados_doc2": pujol["nao_importados_doc2"],
        "calixto_anexos": calixto["anexos"],
        "importacao_fontes_futuras": {
            "descricao": (
                "Material integrativo completo entra como fonte nova versionada: extração com "
                "página/unidade/contexto, cruzamento por identidade, conferência de diferenças, "
                "aprovação grupo a grupo; candidata antiga vira substituída sem apagar; faixa "
                "decidida pela proprietária nunca troca automaticamente."
            ),
            "campos_fonte": ["id", "titulo", "autor", "edicao_ano", "arquivo", "data_entrada", "versao", "estado"],
            "campos_item": ["marcador_id_ou_nome", "texto_original", "min", "max", "unidade", "contexto", "pagina_pdf"],
            "estados_item": ["candidata", "provisoria_governando", "aprovada", "substituida", "divergente_da_decidida"],
        },
        "marcadores": lista,
    }
    destino = RAIZ / "data/banco-marcadores-camadas.json"
    destino.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(contagens, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
