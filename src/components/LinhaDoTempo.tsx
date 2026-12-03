'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deIso, formatarDuracao, paraMinutos } from '@/lib/datas';
import { type Item, usePlanner } from '@/lib/store';
import { IconeCalendario, IconeCheck, IconeLapis, IconeLixo, IconeNota, IconePrazo } from './Icones';

function prazoTexto(iso: string) {
  const d = deIso(iso);
  return `Prazo: ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function LinhaDoTempo({
  itens,
  agoraMin,
  mostrarAgora = true,
  textoVazio = 'Nada marcado para hoje. Toque no + para criar uma tarefa ou evento.',
}: {
  itens: Item[];
  agoraMin: number;
  mostrarAgora?: boolean;
  textoVazio?: string;
}) {
  const { atualizar } = usePlanner();
  const router = useRouter();
  const [aberto, setAberto] = useState<string | null>(null);

  if (itens.length === 0) {
    return <p className="vazio">{textoVazio}</p>;
  }

  const ordenados = [...itens].sort((a, b) => paraMinutos(a.inicio) - paraMinutos(b.inicio));
  // O traço "agora" fica acima do bloco que está acontecendo (ou do próximo).
  let posAgora = ordenados.findIndex((it) => paraMinutos(it.fim) > agoraMin);
  if (posAgora < 0) posAgora = ordenados.length;

  const alternarFeita = (id: string) =>
    atualizar((d) => ({ ...d, itens: d.itens.map((it) => (it.id === id ? { ...it, feita: !it.feita } : it)) }));

  const apagar = (it: Item) => {
    if (!confirm(`Apagar "${it.titulo}"?`)) return;
    atualizar((d) => ({ ...d, itens: d.itens.filter((x) => x.id !== it.id) }));
  };

  const blocos = ordenados.map((it) => {
    const ini = paraMinutos(it.inicio);
    const fim = paraMinutos(it.fim);
    const tarefa = it.tipo === 'tarefa';
    const apagado = tarefa ? it.feita : fim <= agoraMin;
    const abrir = aberto === it.id;
    const altura = Math.max(52, Math.min(96, Math.round((fim - ini) * 0.5)));

    return (
      <div className="bloco-linha" key={it.id}>
        <span className="bloco-hora" style={{ color: apagado ? 'var(--suave)' : 'var(--tinta)' }}>{it.inicio}</span>
        <div className={`trilho${apagado ? ' apagado' : ''}`}>
          <span className="bolinha" />
          <span className="fio" />
        </div>
        <div className={`bloco${apagado ? ' apagado' : ''}`} style={{ background: it.cor, minHeight: altura }}>
          <div className="bloco-topo">
            <button className="bloco-texto" aria-expanded={abrir} onClick={() => setAberto(abrir ? null : it.id)}>
              <span className="bloco-titulo">
                {!tarefa && <IconeCalendario />}
                {it.titulo}
                {it.notas && <IconeNota />}
              </span>
              <span className="bloco-sub">
                {it.inicio}–{it.fim} · {formatarDuracao(fim - ini)}
              </span>
              {tarefa && it.prazo && (
                <span className="bloco-sub" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <IconePrazo /> {prazoTexto(it.prazo)}
                </span>
              )}
            </button>
            {tarefa && (
              <button
                className="check"
                aria-pressed={it.feita}
                aria-label={it.feita ? `Desmarcar ${it.titulo}` : `Marcar como feita: ${it.titulo}`}
                onClick={() => alternarFeita(it.id)}
              >
                <span className={it.feita ? 'on' : ''}>{it.feita && <IconeCheck />}</span>
              </button>
            )}
          </div>
          {abrir && (
            <div className="detalhes">
              {it.notas && <div className="nota">{it.notas}</div>}
              <div className="acoes">
                <button className="acao" onClick={() => router.push(`/novo?id=${it.id}&n=${Date.now()}`)}><IconeLapis /> Editar</button>
                <button className="acao" onClick={() => apagar(it)}><IconeLixo /> Apagar</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  });

  const marcador = (
    <div className="agora" key="agora" aria-label="Agora">
      <span>agora</span>
      <span className="bolinha-agora" />
      <span className="traco" />
    </div>
  );

  return (
    <div className="linha-tempo">
      {mostrarAgora ? [...blocos.slice(0, posAgora), marcador, ...blocos.slice(posAgora)] : blocos}
    </div>
  );
}
