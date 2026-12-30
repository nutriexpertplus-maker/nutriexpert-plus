// Ajuste 30/12/2026: análise individual é só do exame, sem escolher
// itens; itens/objetivos só ao gerar relatório (um ou vários).
import { readFileSync } from "node:fs";
const raiz = new URL("..", import.meta.url).pathname;
let falhas = 0, total = 0;
const ok = (c, n) => { total++; c ? console.log(`ok - ${n}`) : (falhas++, console.error(`FALHOU - ${n}`)); };
const fluxo = readFileSync(`${raiz}components/FluxoNovaAnalise.tsx`, "utf8");
const dash = readFileSync(`${raiz}components/NovaAnalise.tsx`, "utf8");
const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
const rascunho = readFileSync(`${raiz}lib/rascunho-analise.ts`, "utf8");
ok(!fluxo.includes("SERVICOS_ANALISE.map") && !fluxo.includes("OBJETIVOS_PACIENTE.map"), "individual: sem escolha de itens/objetivos");
ok(fluxo.includes('["Paciente", "Exame", "Conferência"]'), "individual: 3 etapas simples");
ok(fluxo.includes('servicos: ["exame"]'), "histórico: exame salvo só como exame");
ok(fluxo.includes('fluxo: "exame_historico"') && rascunho.includes('"exame_historico"'), "rascunho novo marcado, antigo mapeado sem perder ponto");
ok(!dash.includes("SERVICOS_ANALISE"), "dashboard: sem escolher itens");
ok(detalhe.includes("Itens para gerar") && detalhe.includes("Objetivos da paciente"), "gerar relatório: itens e objetivos aqui");
ok(detalhe.includes("escolhidas.length < 1"), "um exame só já gera relatório");
ok(detalhe.includes("descritivo temporal"), "vários exames geram o temporal");
if (falhas) { console.error(`\n${falhas} de ${total} falharam`); process.exit(1); }
console.log(`\n${total}/${total} testes exame-no-histórico sem itens passaram.`);
