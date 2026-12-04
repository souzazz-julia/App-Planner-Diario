'use client';

import { useEffect, useRef } from 'react';
import { registrarServiceWorker, sincronizarAgenda } from '@/lib/notificacoes';
import { usePlanner } from '@/lib/store';

/** Fica invisível: registra o service worker e manda a agenda de avisos quando algo muda. */
export default function SincronizarAvisos() {
  const { dados, pronto } = usePlanner();
  const ultimo = useRef(0);

  useEffect(() => {
    registrarServiceWorker();
  }, []);

  // Espera 3 segundos depois da última mudança (pra não mandar a cada letra digitada)
  useEffect(() => {
    if (!pronto) return;
    const t = setTimeout(() => {
      ultimo.current = Date.now();
      sincronizarAgenda(dados).catch((e) => console.error('Sincronizar avisos', e));
    }, 3000);
    return () => clearTimeout(t);
  }, [dados, pronto]);

  // Ao voltar para o app depois de um tempo, renova a agenda (os 14 dias andam junto)
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimo.current > 10 * 60000) {
        ultimo.current = Date.now();
        sincronizarAgenda(dados).catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [dados]);

  return null;
}
