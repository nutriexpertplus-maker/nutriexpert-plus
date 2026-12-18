#!/usr/bin/env python3
"""Aplica a direção de quartil sugerida aos 92 marcadores.

Decisão da proprietária (17/12/2026): "constrói direção dos quartis e
razões com suas sugestões, eu reviso depois". As direções abaixo são
SUGESTÃO aguardando revisão dela, marcador a marcador — ficam
marcadas como tal nos dados (`direcao_quartil_status`) e são
editáveis em data/marcadores.json sem migração nenhuma.

Direções:
- superior: marcador desejável, olhar o quartil superior (ex.: B12);
- inferior: marcador indesejável, olhar o quartil inferior
  (ex.: homocisteína, RDW);
- meio: ótimo no meio da faixa (eletrólitos, hemograma, leucograma);
- depende_contexto: depende da fase do ciclo / sexo / idade
  (hormônios) — sem direção forçada;
- nao_usar: qualitativo, sem quartil numérico.

Quartil é leitura posicional dentro da faixa-base; direção NÃO é
faixa funcional inventada. Onde ela já definiu faixa funcional
(Vitamina D 50–70), a faixa continua mandando.

Uso:
  python3 scripts/aplicar-direcao-quartis.py           # aplica
  python3 scripts/aplicar-direcao-quartis.py --check   # valida
"""

import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARQUIVO = RAIZ / "data/marcadores.json"
STATUS = "sugestao_aguardando_revisao"
ORIGEM = (
    "Sugestão aplicada em 17/12/2026 a pedido da proprietária "
    "(“eu reviso depois”) — aguardando revisão dela, marcador a marcador."
)

DIRECOES = {
    # Hemograma — série vermelha: meio, exceto RDW (inferior)
    "chcm": "meio", "hcm": "meio", "hematocrito": "meio",
    "hemoglobina": "meio", "hemacias": "meio", "rdw": "inferior",
    "vcm": "meio",
    # Hemograma — série branca: leucograma no meio; formas jovens e
    # basófilos no inferior; qualitativos sem quartil
    "bastoes": "inferior", "basofilos": "inferior", "blastos": "nao_usar",
    "eosinofilos": "meio", "leucocitos": "meio", "linfocitos": "meio",
    "metamielocitos": "nao_usar", "mielocitos": "nao_usar",
    "monocitos": "meio", "segmentados": "meio",
    # Plaquetas e coagulação: meio
    "atividade-da-protrombina": "meio", "inr": "meio",
    "padrao-do-dia-tap": "meio", "plaquetas": "meio", "ptt": "meio",
    "tap": "meio",
    # Cardiovascular / lipídios: HDL superior; resto inferior
    "colesterol-ldl": "inferior", "colesterol-nao-hdl": "inferior",
    "colesterol-total": "inferior", "colesterol-vldl": "inferior",
    "hdl-colesterol": "superior", "homocisteina": "inferior",
    "triglicerideos": "inferior",
    # Metabólico / glicêmico
    "glicose": "meio", "glicose-estimada-media": "inferior",
    "hemoglobina-glicada-a1c": "inferior", "insulina-basal": "inferior",
    "peptideo-c": "meio", "acido-urico": "inferior",
    # Hepático: enzimas e bilirrubinas inferior; fosfatase no meio
    "bilirrubina-direta": "inferior", "bilirrubina-indireta": "inferior",
    "bilirrubina-total": "inferior", "fosfatase-alcalina": "meio",
    "gama-gt": "inferior", "tgo-ast": "inferior", "tgp-alt": "inferior",
    # Proteínas: albumina superior; resto meio
    "albumina": "superior", "globulinas": "meio",
    "proteinas-totais": "meio", "relacao-a-g": "meio",
    # Renal: meio
    "creatinina": "meio", "ureia-soro": "meio",
    # Eletrólitos e minerais: meio; magnésio e zinco superior
    "cloretos-soro": "meio", "calcio-soro": "meio", "magnesio": "superior",
    "potassio-sangue": "meio", "sodio": "meio", "zinco": "superior",
    # Ferro / anemia: meio (ferritina alta também é sinal de inflamação)
    "ferritina-serica": "meio", "ferro-serico": "meio",
    # Vitaminas: superior (na Vitamina D a faixa dela manda)
    "vitamina-b12": "superior", "vitamina-c": "superior",
    "vitamina-d3-25-hidroxi": "superior", "acido-folico": "superior",
    # Tireoide: anticorpos inferior; hormônios e TSH no meio
    "anti-tpo": "inferior", "anticorpo-antitireoglobulina": "inferior",
    "t3-total": "meio", "t4-livre": "meio", "trab": "inferior",
    "tsh-ultrassensivel": "meio",
    # Hormônios: dependem de fase do ciclo/sexo/idade; prolactina
    # inferior; SHBG e cortisol no meio (cortisol depende do horário)
    "androstenediona": "depende_contexto", "cortisol-basal": "meio",
    "dhea-s": "depende_contexto", "di-hidrotestosterona-dht": "depende_contexto",
    "estradiol": "depende_contexto", "estrona": "depende_contexto",
    "fsh": "depende_contexto", "lh": "depende_contexto",
    "progesterona": "depende_contexto", "prolactina": "inferior",
    "shbg": "meio", "testosterona": "depende_contexto",
    # Intestino / fungos / imunidade: anticorpos e inflamação no
    # inferior; qualitativos sem quartil
    "anticorpos-iga-anti-helicobacter-pylori": "inferior",
    "anticorpos-igm-anti-candida-albicans": "nao_usar",
    "calprotectina-fecal": "inferior",
    "candida-albicans-iga-anticorpos-anti": "inferior",
    "candida-albicans-igg-anticorpos-anti": "inferior",
    "enolase-neuronal-especifica": "inferior",
    "fator-de-necrose-tumoral-tnf": "inferior",
    "helicobacter-pylori-igg": "inferior", "ige-total": "inferior",
    "indican-pesquisa": "nao_usar", "pesquisa-de-fungos": "nao_usar",
    "sangue-oculto-pesquisa": "nao_usar",
    "titulo-igm-anti-candida-albicans": "nao_usar",
}

VALIDAS = {"superior", "inferior", "meio", "depende_contexto", "nao_usar"}


def main() -> int:
    dados = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    marcadores = dados["marcadores"]
    ids = {m["id"] for m in marcadores}
    erros = []
    if ids != set(DIRECOES):
        erros.append(
            f"ids divergem: sem direção {sorted(ids - set(DIRECOES))}; "
            f"direção sem marcador {sorted(set(DIRECOES) - ids)}"
        )
    for marcador in marcadores:
        direcao = DIRECOES.get(marcador["id"])
        if direcao not in VALIDAS:
            erros.append(f"{marcador['id']}: direção inválida {direcao}")
        if marcador["tipo_resultado"] != "quantitativo" and direcao != "nao_usar":
            erros.append(f"{marcador['id']}: qualitativo deve ser nao_usar")
        marcador["direcao_quartil"] = direcao
        marcador["direcao_quartil_status"] = STATUS
        marcador["direcao_quartil_origem"] = ORIGEM
    if erros:
        for erro in erros:
            print(f"ERRO: {erro}")
        return 1
    texto = json.dumps(dados, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv:
        if ARQUIVO.read_text(encoding="utf-8") != texto:
            print("ERRO: data/marcadores.json difere do aplicado; rode sem --check.")
            return 1
        print("OK: 92 marcadores com direção de quartil sugerida, arquivo idêntico.")
        return 0
    ARQUIVO.write_text(texto, encoding="utf-8")
    from collections import Counter
    print("Direções aplicadas:", dict(Counter(DIRECOES.values())))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
