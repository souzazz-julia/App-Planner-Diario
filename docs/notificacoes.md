# Como funcionam as notificações

O iPhone só mostra notificações de apps da web quando o app está instalado na tela de início (iOS 16.4 ou mais novo). Como os dados ficam no aparelho, o servidor precisa saber **quando** avisar:

1. O app monta a lista de avisos dos próximos 14 dias (alertas de tarefas e eventos, lembretes de água e remédios) e manda para `/api/agenda` sempre que algo muda ou quando o app é aberto.
2. O servidor guarda essa lista no Supabase (tabelas em `supabase/schema.sql`).
3. O Cron do Supabase chama `/api/enviar` a cada minuto. A rota pega os avisos que chegaram na hora e envia por Web Push (biblioteca `web-push`, chaves VAPID).
4. O service worker (`public/sw.js`) recebe e mostra a notificação.

## Configuração

1. Supabase: criar o projeto e rodar `supabase/schema.sql` no SQL Editor.
2. Vercel: cadastrar as variáveis do `.env.example` e fazer um novo deploy.
3. Supabase → Integrations → Cron: job a cada minuto (`* * * * *`), HTTP POST para `https://<app>.vercel.app/api/enviar` com o cabeçalho `Authorization: Bearer <CRON_SECRET>`.
4. No iPhone, abrir o app pelo ícone → Ajustes → ligar Notificações → Enviar notificação de teste.

## Limites conhecidos

- Se o app ficar mais de 14 dias sem ser aberto, os avisos param até a próxima abertura.
- Os títulos dos avisos ficam guardados no Supabase do projeto (acesso só pelo servidor, com RLS ligado e sem políticas públicas).
