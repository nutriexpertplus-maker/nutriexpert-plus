// Cartão limpo + históricos primeiro (30/12/2026, noite): sem despejo
// de queixas no cartão, botões claros, ficha abre nos dois históricos.
import { readFileSync } from "node:fs";
const raiz = new URL("..", import.meta.url).pathname;
const pacientes = readFileSync(`${raiz}components/Pacientes.tsx`, "utf8");
const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
const css = readFileSync(`${raiz}app/globals.css`, "utf8");
let falhas = 0, total = 0;
function ok(c, nome) { total++; if (c) console.log(`ok - ${nome}`); else { falhas++; console.error(`FALHOU - ${nome}`); } }

ok(!pacientes.includes("anamnese[0]") && !pacientes.includes("Queixas principais"),
  "cartão sem despejo de queixas/anamnese");
ok(pacientes.includes("Abrir paciente") && pacientes.includes("Analisar exame"),
  "cartão com botões claros");
ok(pacientes.includes("exame(s) no histórico") && pacientes.includes("relatório(s) gerado(s)"),
  "cartão mostra contadores dos dois históricos");
ok(!pacientes.includes("guia-relatorio") && !pacientes.includes("Abrir relatório"),
  "sem banner nem botão quebrado no cartão");
ok(detalhe.includes('useState<AbaId>("exames")'), "ficha abre nos históricos");
ok(detalhe.indexOf('rotulo: "Históricos"') < detalhe.indexOf('rotulo: "Visão geral"'),
  "aba Históricos é a primeira; resto em abas");
ok(detalhe.includes("Histórico de exames") && detalhe.includes("Histórico de relatórios gerados"),
  "dois históricos na primeira tela");
ok(detalhe.includes('id="gerar-relatorio"') && detalhe.includes("irParaGerarRelatorio"),
  "Gerar relatório visível e leva ao gerador");
ok(!detalhe.includes("Informações do paciente") && !detalhe.includes("guia-simples"),
  "sem bloco grande de informações nem guia poluindo");
ok(detalhe.indexOf("Histórico de relatórios gerados") > detalhe.indexOf('id="gerar-relatorio"'),
  "relatórios gerados logo abaixo do gerador, sempre visíveis");
ok(css.includes(".paciente-card") && css.includes("white-space: nowrap") &&
  css.includes(".historico-relatorios"), "fontes menores e botões sem quebra");
if (falhas) { console.error(`\n${falhas} de ${total} falharam`); process.exit(1); }
console.log(`\n${total}/${total} testes de paciente/históricos passaram.`);
