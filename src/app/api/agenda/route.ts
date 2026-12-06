// Recebe do aparelho a lista de avisos dos próximos dias e guarda no Supabase.
import { configurado, idValido, supabase, respostaDeErro } from '@/lib/servidor';

const MAXIMO = 800;

interface Aviso {
  quando: string;
  titulo: string;
  corpo?: string;
}

export async function POST(request: Request) {
  try {
    return await processar(request);
  } catch (erro) {
    return respostaDeErro(erro);
  }
}

async function processar(request: Request) {
  if (!configurado()) return Response.json({ erro: 'Notificações ainda não configuradas no servidor' }, { status: 503 });

  let corpo: { dispositivo?: unknown; inscricao?: unknown; avisos?: unknown };
  try {
    corpo = await request.json();
  } catch {
    return Response.json({ erro: 'JSON inválido' }, { status: 400 });
  }

  const { dispositivo, inscricao, avisos } = corpo;
  const inscricaoOk =
    !!inscricao && typeof inscricao === 'object' && typeof (inscricao as { endpoint?: unknown }).endpoint === 'string';
  if (!idValido(dispositivo) || !inscricaoOk || !Array.isArray(avisos)) {
    return Response.json({ erro: 'Dados incompletos' }, { status: 400 });
  }

  const agora = Date.now();
  const limpos = (avisos as Aviso[])
    .filter((a) => a && typeof a.titulo === 'string' && !Number.isNaN(Date.parse(a.quando)) && Date.parse(a.quando) > agora - 60000)
    .slice(0, MAXIMO)
    .map((a) => ({
      dispositivo,
      quando: new Date(a.quando).toISOString(),
      titulo: a.titulo.slice(0, 120),
      corpo: (a.corpo ?? '').slice(0, 200),
    }));

  // 1. Guarda (ou atualiza) a inscrição deste aparelho
  await supabase('dispositivos?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ id: dispositivo, inscricao, atualizado_em: new Date().toISOString() }),
  });
  // 2. Troca os avisos futuros ainda não enviados pela lista nova
  await supabase(`notificacoes?dispositivo=eq.${dispositivo}&enviada=eq.false`, { method: 'DELETE' });
  if (limpos.length) {
    await supabase('notificacoes', { method: 'POST', body: JSON.stringify(limpos) });
  }

  return Response.json({ ok: true, avisos: limpos.length });
}
