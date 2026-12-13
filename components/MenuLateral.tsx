"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, GraduationCap, LayoutDashboard, Leaf, LogOut, Menu, Package, Settings, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const ITENS = [
  { rotulo: "Dashboard", href: "/dashboard", Icone: LayoutDashboard },
  { rotulo: "Pacientes", href: "/pacientes", Icone: Users },
  { rotulo: "Bibliotecas", href: "/bibliotecas", Icone: BookOpen },
  { rotulo: "Estoque", href: "/estoque", Icone: Package },
  { rotulo: "Configurações", href: "/configuracoes", Icone: Settings },
  { rotulo: "Tutorial", href: "/tutorial", Icone: GraduationCap },
];

export default function MenuLateral({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className={`menu-lateral${aberto ? " aberto" : ""}`}>
      <div className="menu-marca">
        <span className="menu-marca-icone"><Leaf size={22} aria-hidden /></span>
        <span>
          <strong>NutriExpert</strong>
          <span className="menu-marca-sub">Nutrição Funcional</span>
        </span>
        <button type="button" className="menu-alternar" aria-label={aberto ? "Fechar menu" : "Abrir menu"} aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
          {aberto ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <nav className="menu-nav">
        {ITENS.map(({ rotulo, href, Icone }) => {
          const ativo = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} className={`menu-item${ativo ? " ativo" : ""}`} onClick={() => setAberto(false)}>
              <Icone size={19} aria-hidden />{rotulo}
            </Link>
          );
        })}
      </nav>
      <div className="menu-rodape">
        <div className="menu-usuario">{email}</div>
        <button type="button" className="menu-item" onClick={sair}>
          <LogOut size={19} aria-hidden />Sair
        </button>
      </div>
    </aside>
  );
}
