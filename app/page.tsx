import { redirect } from "next/navigation";

// A raiz leva ao Dashboard; se não houver login, o middleware
// redireciona para a tela de login.
export default function Home() {
  redirect("/dashboard");
}
