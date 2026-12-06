// Só roda no servidor (rotas de API). Fala com o Supabase e envia as notificações.
import { type PushSubscription, sendNotification, setVapidDetails } from 'web-push';

// Aceita a URL com barra no final ou com /rest/v1 colado por engano
const URL_SUPABASE = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const CHAVE_SUPABASE = (process.env.SUPABASE_SECRET_KEY ?? '').trim();

export function configurado(): boolean {
  return !!(URL_SUPABASE && CHAVE_SUPABASE && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** Chamada à API REST do Supabase (o "caderno na nuvem"). */
export async function supabase(caminho: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    apikey: CHAVE_SUPABASE,
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  // Chaves antigas (JWT) também precisam do cabeçalho Authorization
  if (CHAVE_SUPABASE.startsWith('eyJ')) headers.Authorization = `Bearer ${CHAVE_SUPABASE}`;
  const resposta = await fetch(`${URL_SUPABASE}/rest/v1/${caminho}`, { ...init, headers, cache: 'no-store' });
  if (!resposta.ok) {
    // Detalhes ficam só no log da Vercel; o app mostra uma mensagem simples
    console.error(`Supabase ${resposta.status}: ${(await resposta.text()).slice(0, 300)}`);
    throw new Error('Não foi possível salvar no servidor. Tente de novo daqui a pouco.');
  }
  const texto = await resposta.text();
  return texto ? JSON.parse(texto) : null;
}

let vapidPronto = false;
function prepararVapid() {
  if (vapidPronto) return;
  setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:planner@example.com',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  vapidPronto = true;
}

/** Resposta de erro em JSON, para o app mostrar o motivo. */
export function respostaDeErro(erro: unknown) {
  console.error(erro);
  return Response.json({ erro: 'Não foi possível salvar no servidor. Tente de novo daqui a pouco.' }, { status: 500 });
}

/** Envia uma notificação. Devolve false se a inscrição não vale mais (app desinstalado, permissão tirada). */
export async function enviarPush(inscricao: PushSubscription, conteudo: { titulo: string; corpo?: string; tag?: string }) {
  prepararVapid();
  try {
    await sendNotification(inscricao, JSON.stringify(conteudo), { TTL: 60 * 30, urgency: 'high' });
    return true;
  } catch (erro) {
    const status = (erro as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return false;
    throw erro;
  }
}

export function idValido(id: unknown): id is string {
  return typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id);
}
