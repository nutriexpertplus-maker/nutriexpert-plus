"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import {
  desfavoritarProtocolo,
  favoritarProtocolo,
  listarFavoritos,
} from "@/lib/meus-protocolos-dados";

/**
 * Estrela de favorito de um protocolo oficial. Nos cards da biblioteca
 * o estado vem da lista carregada uma vez (favorito/onAlternar); na
 * página do protocolo, sem essas props, o botão busca o próprio estado.
 */
export default function BotaoFavorito({
  protocoloId,
  categoria,
  favorito: favoritoControlado,
  onAlternar,
  comRotulo = false,
}: {
  protocoloId: string;
  categoria: string;
  favorito?: boolean;
  onAlternar?: (protocoloId: string, categoria: string, favoritar: boolean) => void;
  comRotulo?: boolean;
}) {
  const [favoritoInterno, setFavoritoInterno] = useState<boolean | null>(null);
  const [erro, setErro] = useState("");
  const controlado = favoritoControlado !== undefined;
  const favorito = controlado ? favoritoControlado : (favoritoInterno ?? false);

  useEffect(() => {
    if (controlado) return;
    let ativo = true;
    listarFavoritos()
      .then((favoritos) => {
        if (ativo) setFavoritoInterno(favoritos.some((f) => f.protocolo_id === protocoloId));
      })
      .catch(() => {
        if (ativo) setFavoritoInterno(false);
      });
    return () => {
      ativo = false;
    };
  }, [controlado, protocoloId]);

  async function alternar() {
    const favoritar = !favorito;
    setErro("");
    if (controlado) {
      onAlternar?.(protocoloId, categoria, favoritar);
      return;
    }
    setFavoritoInterno(favoritar);
    try {
      if (favoritar) await favoritarProtocolo(protocoloId, categoria);
      else await desfavoritarProtocolo(protocoloId);
    } catch (e) {
      setFavoritoInterno(!favoritar);
      setErro(e instanceof Error ? e.message : "Não foi possível atualizar o favorito.");
    }
  }

  return (
    <span className="favorito-acao">
      <button
        type="button"
        className={`botao-estrela${favorito ? " ativa" : ""}`}
        onClick={alternar}
        aria-pressed={favorito}
        aria-label={favorito ? "Remover dos favoritos" : "Favoritar protocolo"}
        title={favorito ? "Remover dos favoritos" : "Favoritar — aparece em Meus Protocolos"}
      >
        <Star size={19} aria-hidden fill={favorito ? "currentColor" : "none"} />
        {comRotulo && <span>{favorito ? "Favoritado" : "Favoritar"}</span>}
      </button>
      {erro && <span className="favorito-erro" role="alert">{erro}</span>}
    </span>
  );
}
