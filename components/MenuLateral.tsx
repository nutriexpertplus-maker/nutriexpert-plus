"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ITENS = [
  { rotulo: "Dashboard", href: "/dashboard" },
  { rotulo: "Pacientes", href: "/pacientes" },
  { rotulo: "Bibliotecas", href: "/bibliotecas" },
  { rotulo: "Estoque", href: "/estoque" },
  { rotulo: "Configurações", href: "/configuracoes" },
  { rotulo: "Tutorial", href: "/tutorial" },
];

export default function MenuLateral({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="menu-lateral">
      <div className="menu-marca">
        <strong>NutriExpert</strong>
        <span>Nutrição Funcional</span>
      </div>

      <nav>
        {ITENS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`menu-item${pathname === item.href ? " ativo" : ""}`}
          >
            {item.rotulo}
          </Link>
        ))}
      </nav>

      <div className="menu-rodape">
        <div className="menu-usuario">{email}</div>
        <button type="button" className="menu-item" onClick={sair}>
          Sair
        </button>
      </div>
    </aside>
  );
}
