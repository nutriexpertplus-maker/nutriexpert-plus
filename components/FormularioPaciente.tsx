"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  ANAMNESE_VAZIA,
  CAMPOS_ANAMNESE,
  anamneseCompleta,
  prepararPaciente,
  validarPaciente,
  type DadosPaciente,
  type Paciente,
} from "@/lib/fase-b";
import { atualizarPaciente, criarPaciente } from "@/lib/fase-b-dados";

/**
 * Cadastro/edição de paciente com anamnese resumida estruturada.
 * Salva no Supabase da proprietária (RLS: só os próprios registros).
 * Erro do Supabase aparece na tela sem perder o digitado.
 */
export default function FormularioPaciente({
  paciente,
  aoFechar,
  aoSalvar,
}: {
  paciente?: Paciente | null;
  aoFechar: () => void;
  aoSalvar: (paciente: Paciente) => void;
}) {
  const [dados, setDados] = useState<DadosPaciente>({
    nome: paciente?.nome ?? "",
    data_nascimento: paciente?.data_nascimento ?? null,
    sexo: paciente?.sexo ?? null,
    telefone: paciente?.telefone ?? null,
    email: paciente?.email ?? null,
    observacoes: paciente?.observacoes ?? null,
    anamnese: paciente ? anamneseCompleta(paciente.anamnese) : { ...ANAMNESE_VAZIA },
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  function campo(chave: keyof DadosPaciente, valor: string) {
    setDados((atual) => ({ ...atual, [chave]: valor || null }));
  }

  async function salvar() {
    const preparados = prepararPaciente(dados);
    const problema = validarPaciente(preparados);
    if (problema) {
      setErro(problema);
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const salvo = paciente
        ? await atualizarPaciente(paciente.id, preparados)
        : await criarPaciente(preparados);
      aoSalvar(salvo);
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível salvar: ${e.message}`
          : "Não foi possível salvar. Tente de novo.",
      );
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="form-paciente-titulo">
      <div className="modal-cartao">
        <div className="modal-cabecalho">
          <div>
            <h2 id="form-paciente-titulo">
              {paciente ? "Editar paciente" : "Novo paciente"}
            </h2>
            <p>Dados e anamnese resumida ficam só no seu Supabase, visíveis só para você.</p>
          </div>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}>
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="form-grade">
          <label className="filtro form-largo">
            <span>Nome *</span>
            <input
              type="text"
              value={dados.nome}
              onChange={(e) => setDados((a) => ({ ...a, nome: e.target.value }))}
              placeholder="Nome completo"
            />
          </label>
          <label className="filtro">
            <span>Data de nascimento</span>
            <input
              type="date"
              value={dados.data_nascimento ?? ""}
              onChange={(e) => campo("data_nascimento", e.target.value)}
            />
          </label>
          <label className="filtro">
            <span>Sexo</span>
            <select
              value={dados.sexo ?? ""}
              onChange={(e) => campo("sexo", e.target.value)}
            >
              <option value="">Não informado</option>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
              <option value="outro">Outro</option>
            </select>
          </label>
          <label className="filtro">
            <span>Telefone / WhatsApp</span>
            <input
              type="tel"
              value={dados.telefone ?? ""}
              onChange={(e) => campo("telefone", e.target.value)}
              placeholder="(00) 00000-0000"
            />
          </label>
          <label className="filtro">
            <span>E-mail</span>
            <input
              type="email"
              value={dados.email ?? ""}
              onChange={(e) => campo("email", e.target.value)}
              placeholder="nome@exemplo.com"
            />
          </label>
          {(
            [
              ["cpf", "CPF", "000.000.000-00"],
              ["altura_cm", "Altura (cm)", "Ex.: 165"],
              ["peso_kg", "Peso (kg)", "Ex.: 70,5"],
              ["cep", "CEP", "00000-000"],
              ["endereco", "Endereço", "Rua, número, bairro"],
              ["cidade", "Cidade", "Cidade"],
              ["estado", "Estado (UF)", "UF"],
              ["profissao", "Profissão", "Profissão"],
            ] as const
          ).map(([chave, rotulo, dica]) => (
            <label key={chave} className="filtro">
              <span>{rotulo}</span>
              <input
                type="text"
                value={dados.anamnese.cadastro?.[chave] ?? ""}
                placeholder={dica}
                onChange={(e) =>
                  setDados((atual) => ({
                    ...atual,
                    anamnese: {
                      ...atual.anamnese,
                      cadastro: { ...(atual.anamnese.cadastro ?? {}), [chave]: e.target.value },
                    },
                  }))
                }
              />
            </label>
          ))}
          <label className="filtro form-largo">
            <span>Observações</span>
            <textarea
              rows={2}
              value={dados.observacoes ?? ""}
              onChange={(e) => campo("observacoes", e.target.value)}
              placeholder="Observações gerais do cadastro"
            />
          </label>
        </div>

        <h3 className="meus-secao-titulo">Anamnese resumida</h3>
        <p className="form-dica">
          A análise cruza o exame com esta história clínica: queixas, medicamentos,
          suplementos e objetivo aparecem no relatório para a sua avaliação.
        </p>
        <div className="form-grade">
          {CAMPOS_ANAMNESE.map((campoAnamnese) => (
            <label key={campoAnamnese.chave} className="filtro form-largo">
              <span>{campoAnamnese.rotulo}</span>
              <textarea
                rows={2}
                value={dados.anamnese[campoAnamnese.chave]}
                onChange={(e) =>
                  setDados((atual) => ({
                    ...atual,
                    anamnese: { ...atual.anamnese, [campoAnamnese.chave]: e.target.value },
                  }))
                }
                placeholder={campoAnamnese.dica}
              />
            </label>
          ))}
        </div>

        {erro && (
          <div className="aviso aviso-erro mensagem-erro" role="alert">
            <p>{erro}</p>
          </div>
        )}

        <div className="modal-rodape">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </button>
          <button type="button" className="botao-primario" onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando..." : paciente ? "Salvar alterações" : "Cadastrar paciente"}
          </button>
        </div>
      </div>
    </div>
  );
}
