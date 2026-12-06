// Chamada a cada minuto pelo Cron do Supabase: envia os avisos que chegaram na hora.
import type { PushSubscription } from 'web-push';
import { configurado, enviarPush, supabase, respostaDeErro } from '@/lib/servidor';

interface Linha {
  id: number;
  titulo: string;
  corpo: string | null;
  dispositivo: string;
  dispositivos: { inscricao: PushSubscription } | null;
}

export async function POST(request: Request) {
  try {
    return await processar(request);
  } catch (erro) {
    return respostaDeErro(erro);
  }
}

async function processar(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get('authorization') !== `Bearer ${segredo}`) {
    return Response.json({ erro: 'Não autorizado' }, { status: 401 });
  }
  if (!configurado()) return Response.json({ erro: 'Notificações ainda não configuradas' }, { status: 503 });

  const agora = new Date();
  // Avisos atrasados mais de 30 min não são mais enviados (o celular podia estar sem internet)
  const limite = new Date(agora.getTime() - 30 * 60000).toISOString();
  const devidos: Linha[] = await supabase(
    `notificacoes?select=id,titulo,corpo,dispositivo,dispositivos(inscricao)&enviada=eq.false&quando=lte.${agora.toISOString()}&quando=gte.${limite}&order=quando.asc&limit=100`,
  );

  let enviados = 0;
  const invalidos = new Set<string>();
  for (const aviso of devidos) {
    const inscricao = aviso.dispositivos?.inscricao;
    if (!inscricao || invalidos.has(aviso.dispositivo)) continue;
    try {
      const ok = await enviarPush(inscricao, { titulo: aviso.titulo, corpo: aviso.corpo ?? '', tag: `aviso-${aviso.id}` });
      if (ok) enviados++;
      else invalidos.add(aviso.dispositivo);
    } catch (erro) {
      console.error('Falha ao enviar aviso', aviso.id, erro);
    }
  }

  if (devidos.length) {
    const ids = devidos.map((a) => a.id).join(',');
    await supabase(`notificacoes?id=in.(${ids})`, { method: 'PATCH', body: JSON.stringify({ enviada: true }) });
  }
  // Aparelhos que não aceitam mais notificações saem da lista
  for (const id of invalidos) {
    await supabase(`dispositivos?id=eq.${id}`, { method: 'DELETE' });
  }
  // Limpa avisos antigos já enviados
  await supabase(`notificacoes?enviada=eq.true&quando=lt.${new Date(agora.getTime() - 7 * 86400000).toISOString()}`, {
    method: 'DELETE',
  });

  return Response.json({ ok: true, devidos: devidos.length, enviados });
}

// Permite testar abrindo a rota com o mesmo segredo
export const GET = POST;
