// Envia uma notificação de teste na hora, para o aparelho que pediu.
import type { PushSubscription } from 'web-push';
import { configurado, enviarPush, idValido, supabase, respostaDeErro } from '@/lib/servidor';

export async function POST(request: Request) {
  try {
    return await processar(request);
  } catch (erro) {
    return respostaDeErro(erro);
  }
}

async function processar(request: Request) {
  if (!configurado()) return Response.json({ erro: 'Notificações ainda não configuradas no servidor' }, { status: 503 });
  const { dispositivo } = (await request.json().catch(() => ({}))) as { dispositivo?: unknown };
  if (!idValido(dispositivo)) return Response.json({ erro: 'Aparelho inválido' }, { status: 400 });

  const linhas: { inscricao: PushSubscription }[] = await supabase(`dispositivos?select=inscricao&id=eq.${dispositivo}`);
  if (!linhas.length) return Response.json({ erro: 'Aparelho não encontrado' }, { status: 404 });

  const ok = await enviarPush(linhas[0].inscricao, {
    titulo: 'Tudo certo!',
    corpo: 'As notificações do Planner estão funcionando.',
    tag: 'teste',
  });
  return Response.json({ ok });
}
