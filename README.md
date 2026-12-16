# Planner Diário

Organizador pessoal feito sob medida pra mim: água, remédios, tarefas e eventos do dia, num app web que dá pra instalar no iPhone e usar no computador.

## Por que

Os métodos e apps que testei exigiam que eu cuidasse do sistema (revisar lista, atualizar agenda, lembrar de abrir). Esse app segue o contrário: registrar tem que ser rápido, o app vem até mim e mostra só o que importa hoje.

## O que já funciona (v0.1)

- **Hoje:** saudação que muda com o horário (sol de dia, lua à noite), semana atual, água com copo enchendo, check dos remédios, linha do tempo do dia com o traço "agora" se movendo sozinho, check nas tarefas e notas que abrem ao tocar no card
- **Criar e editar:** tarefa ou evento com título, cor, dia, horário, duração, alertas, prazo (tarefas) e notas
- **Repetir:** tarefas e eventos que se repetem em dias da semana (trabalho, faculdade, tirar o lixo); cada dia tem o próprio check, e dá para apagar só um dia ou todos
- **Semana clicável:** toque num dia (ou use as setas) para ver a linha do tempo de outro dia; dias com evento ganham uma bolinha rosa
- **Caixa de entrada:** aba Tarefas com todas as tarefas de todos os dias (atrasadas primeiro); aba Anotações com anotar rápido pelo + (sem data nem horário) e ver tudo separado por cor: Para triar, Faz logo, Agendar na semana, Lote de rapidinhas, Quebrar em passos e Repensar, com filtros para ver só as rapidinhas ou só as pesadas
- **Triagem:** uma anotação por vez, respondendo quanto esforço e quão importante; o app mostra para onde ela vai
- **Histórico:** água por semana e por mês, média diária e dias com a meta batida
- **Notificações no celular:** alertas de tarefas e eventos e lembretes de água e remédios chegam no iPhone mesmo com o app fechado (Web Push + Cron do Supabase; detalhes em `docs/notificacoes.md`)
- **Lembretes:** lista dos próximos alertas
- **Minhas listas:** atalhos na tela Hoje para listas do dia a dia. **Compras** (separada por lugar, com quantidade e carrinho) , **Mídia** (filmes e séries para ver, vendo e já vistos, com sorteio e nota) e **Passeios** (quero ir e já fui, com lugar, custo e sorteio)
- **Finanças:** o botão Finanças no topo do Hoje troca o app para o modo financeiro (e o botão Planner volta). O + anota um gasto ou uma entrada: valor, categoria, dia, já paguei ou vou pagar, se foi no cartão e se repete todo mês ou é parcelado. **Mês** mostra a sobra, o que já gastei e o que ainda vou gastar, com a lista de lançamentos; **Futuro** mostra a sobra prevista dos próximos meses; **Cartão** mostra a fatura de cada mês; **Categorias** mostra quanto foi para cada uma
- **Ajustes:** seu nome (usado na saudação), meta de água, quantidades dos botões de água, nomes dos remédios e lembretes de água e remédios (horário e dias da semana)

Os dados ficam salvos no próprio aparelho por enquanto.

## Próximos passos


- Salvar os dados no Supabase (sincronizar celular e computador)
- Resumo semanal com IA
- Caixa de entrada: anotação de "Faz logo" virar tarefa de hoje com um toque
- Tela de remédios com mais informações e os lembretes de remédio no mesmo lugar
- Registro de humor e emoções, com espaço para descrever o que estou sentindo
- Ajustes mais modulares e com menos informação por tela

## Tecnologias

Next.js (App Router) + TypeScript, como PWA. Hospedagem na Vercel. Notificações com Web Push (`web-push`) e Supabase (Postgres + Cron).

## Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.
