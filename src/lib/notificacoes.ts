'use client';

// Notificações no celular: monta a lista de avisos dos próximos dias e manda para o servidor,
// que dispara cada um na hora certa (mesmo com o app fechado).

import { isoDia, paraMinutos } from './datas';
import { tituloLembrete } from './lembretes';
import { itensDoDia } from './ocorrencias';
import type { Dados } from './store';

const DIAS_A_FRENTE = 14;
const CHAVE_DISPOSITIVO = 'planner-dispositivo';
const CHAVE_LIGADO = 'planner-notificacoes';

export interface Aviso {
  quando: string; // ISO (UTC)
  titulo: string;
  corpo: string;
}

function textoAntes(min: number, inicio: string): string {
  if (min === 0) return `Começa agora, às ${inicio}`;
  if (min === 1440) return `Amanhã às ${inicio}`;
  if (min === 60) return `Começa em 1h, às ${inicio}`;
  return `Começa em ${min} min, às ${inicio}`;
}

/** Todos os avisos dos próximos 14 dias: alertas de tarefas/eventos e lembretes de água e remédios. */
export function montarAgenda(dados: Dados, agora = new Date()): Aviso[] {
  const avisos: Aviso[] = [];
  for (let soma = 0; soma <= DIAS_A_FRENTE; soma++) {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + soma);
    const iso = isoDia(dia);

    for (const it of itensDoDia(dados.itens, iso)) {
      if (it.tipo === 'tarefa' && it.feita) continue;
      for (const min of it.alertas) {
        const quando = new Date(dia);
        quando.setMinutes(paraMinutos(it.inicio) - min);
        avisos.push({ quando: quando.toISOString(), titulo: it.titulo, corpo: textoAntes(min, it.inicio) });
      }
    }

    for (const l of dados.lembretes) {
      if (!l.ativo || !l.dias.includes(dia.getDay())) continue;
      const quando = new Date(dia);
      quando.setMinutes(paraMinutos(l.horario));
      avisos.push({
        quando: quando.toISOString(),
        titulo: tituloLembrete(l, dados.ajustes.remedios),
        corpo: l.tipo === 'agua' ? 'Hora de um copo de água.' : 'Hora do remédio.',
      });
    }
  }
  const agoraMs = agora.getTime();
  return avisos.filter((a) => Date.parse(a.quando) > agoraMs).sort((a, b) => a.quando.localeCompare(b.quando));
}

// ---------- Aparelho ----------

export function suportaNotificacoes(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** No iPhone, notificação só funciona com o app aberto pelo ícone da tela de início. */
export function abertoComoApp(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export function notificacoesLigadas(): boolean {
  return localStorage.getItem(CHAVE_LIGADO) === '1' && Notification.permission === 'granted';
}

export function idDoDispositivo(): string {
  let id = localStorage.getItem(CHAVE_DISPOSITIVO);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CHAVE_DISPOSITIVO, id);
  }
  return id;
}

export function registrarServiceWorker() {
  if (!suportaNotificacoes()) return;
  navigator.serviceWorker.register('/sw.js').catch((e) => console.error('Service worker', e));
}

function chaveVapid(): Uint8Array<ArrayBuffer> {
  const base64 = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
  const ajustada = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bruto = atob(ajustada);
  const saida = new Uint8Array(new ArrayBuffer(bruto.length));
  for (let i = 0; i < bruto.length; i++) saida[i] = bruto.charCodeAt(i);
  return saida;
}

async function inscricaoAtual(criar: boolean): Promise<PushSubscription | null> {
  const registro = await navigator.serviceWorker.ready;
  const existente = await registro.pushManager.getSubscription();
  if (existente || !criar) return existente;
  return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveVapid() });
}

async function enviarAgenda(inscricao: PushSubscription, avisos: Aviso[]) {
  const resposta = await fetch('/api/agenda', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dispositivo: idDoDispositivo(), inscricao: inscricao.toJSON(), avisos }),
  });
  if (!resposta.ok) {
    const { erro } = await resposta.json().catch(() => ({ erro: '' }));
    throw new Error(erro || `Erro ${resposta.status}`);
  }
}

/** Pede permissão (precisa ser chamado num toque) e liga as notificações. */
export async function ligarNotificacoes(dados: Dados): Promise<void> {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') throw new Error('permissao');
  const inscricao = await inscricaoAtual(true);
  if (!inscricao) throw new Error('Não foi possível ativar');
  await enviarAgenda(inscricao, montarAgenda(dados));
  localStorage.setItem(CHAVE_LIGADO, '1');
}

export async function desligarNotificacoes(): Promise<void> {
  const inscricao = await inscricaoAtual(false);
  if (inscricao) {
    await enviarAgenda(inscricao, []).catch(() => undefined);
    await inscricao.unsubscribe();
  }
  localStorage.removeItem(CHAVE_LIGADO);
}

/** Manda a agenda atualizada (chamado sempre que algo muda). */
export async function sincronizarAgenda(dados: Dados): Promise<void> {
  if (!suportaNotificacoes() || !notificacoesLigadas()) return;
  const inscricao = await inscricaoAtual(false);
  if (inscricao) await enviarAgenda(inscricao, montarAgenda(dados));
}

export async function enviarTeste(): Promise<void> {
  const resposta = await fetch('/api/teste', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dispositivo: idDoDispositivo() }),
  });
  if (!resposta.ok) {
    const { erro } = await resposta.json().catch(() => ({ erro: '' }));
    throw new Error(erro || `Erro ${resposta.status}`);
  }
}
