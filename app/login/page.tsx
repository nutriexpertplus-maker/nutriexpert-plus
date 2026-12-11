"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { IconeCapsula, IconeFolha, IconeFrasco } from "@/components/Icones";

function mensagemDeErro(mensagem: string): string {
  const texto = mensagem.toLowerCase();

  if (texto.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Confira os dados e tente de novo.";
  }
  if (texto.includes("email not confirmed")) {
    return "Este e-mail ainda não foi confirmado. Verifique sua caixa de entrada.";
  }
  if (texto.includes("too many requests") || texto.includes("rate limit")) {
    return "Muitas tentativas seguidas. Aguarde um pouco e tente novamente.";
  }
  if (texto.includes("failed to fetch") || texto.includes("network")) {
    return "Não foi possível conectar. Verifique sua internet e tente de novo.";
  }
  return "Não foi possível entrar agora. Tente novamente em instantes.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEntrando(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });

    if (error) {
      setErro(mensagemDeErro(error.message));
      setEntrando(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="login-pagina">
      <section className="login-arte">
        <div className="login-marca">
          <h1>NutriExpert — Nutrição Funcional</h1>
          <p>Seus exames, com o seu olhar funcional</p>
        </div>

        <div className="login-pilares">
          <div className="login-pilar">
            <IconeFolha />
            <div>
              <strong>Alimentos saudáveis</strong>
              <span>Nutrição de verdade, no centro do cuidado</span>
            </div>
          </div>
          <div className="login-pilar">
            <IconeCapsula />
            <div>
              <strong>Suplementação</strong>
              <span>Ativos e protocolos organizados em um só lugar</span>
            </div>
          </div>
          <div className="login-pilar">
            <IconeFrasco />
            <div>
              <strong>Análise laboratorial</strong>
              <span>Exames lidos com olhar funcional</span>
            </div>
          </div>
        </div>
      </section>

      <section className="login-formulario-area">
        <form className="login-cartao" onSubmit={entrar}>
          <h2>Entrar</h2>
          <p className="subtitulo">
            Acesse com o e-mail e a senha cadastrados para você.
          </p>

          {erro && (
            <div className="mensagem-erro" role="alert">
              {erro}
            </div>
          )}

          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
          </div>

          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <div className="campo-senha">
              <input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Sua senha"
              />
              <button
                type="button"
                className="botao-mostrar-senha"
                onClick={() => setMostrarSenha((valor) => !valor)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenha ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>

          <button type="submit" className="botao-entrar" disabled={entrando}>
            {entrando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </section>
    </div>
  );
}
