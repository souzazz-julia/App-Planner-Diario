'use client';

import { useState } from 'react';
import { DIAS_CURTOS, MESES, diasDaSemana, diasDoMes, formatarLitros, isoDia } from '@/lib/datas';
import { useAgora, usePlanner } from '@/lib/store';

export default function Historico() {
  const { dados, pronto } = usePlanner();
  const agora = useAgora(60000);
  const [periodo, setPeriodo] = useState<'semana' | 'mes'>('semana');

  if (!pronto || !agora) return <main className="carregando" />;

  const hoje = isoDia(agora);
  const meta = dados.ajustes.metaAgua;
  const dias = periodo === 'semana' ? diasDaSemana(agora) : diasDoMes(agora);
  const totais = dias.map((d) => {
    const iso = isoDia(d);
    return { d, iso, ml: (dados.agua[iso] ?? []).reduce((s, v) => s + v, 0) };
  });

  // Números só dos dias que já chegaram (até hoje)
  const ateHoje = totais.filter((t) => t.iso <= hoje);
  const comRegistro = ateHoje.filter((t) => t.ml > 0);
  const media = comRegistro.length ? Math.round(comRegistro.reduce((s, t) => s + t.ml, 0) / comRegistro.length) : 0;
  const diasMeta = ateHoje.filter((t) => t.ml >= meta).length;

  const maior = Math.max(meta, ...totais.map((t) => t.ml));
  const colunas = { gridTemplateColumns: `repeat(${dias.length}, minmax(0, 1fr))` };
  const titulo =
    periodo === 'semana'
      ? `${dias[0].getDate()}/${dias[0].getMonth() + 1} a ${dias[6].getDate()}/${dias[6].getMonth() + 1}`
      : `${MESES[agora.getMonth()]} de ${agora.getFullYear()}`;

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Histórico</h1>
      </div>

      <div className="alternador" role="group" aria-label="Período">
        <button className={periodo === 'semana' ? 'on' : ''} style={periodo === 'semana' ? { background: 'var(--lirio)' } : undefined} aria-pressed={periodo === 'semana'} onClick={() => setPeriodo('semana')}>
          Semana
        </button>
        <button className={periodo === 'mes' ? 'on' : ''} style={periodo === 'mes' ? { background: 'var(--lirio)' } : undefined} aria-pressed={periodo === 'mes'} onClick={() => setPeriodo('mes')}>
          Mês
        </button>
      </div>

      <section className="card-branco">
        <div className="cabecalho-card">
          <h2 style={{ fontSize: 15 }}>Água</h2>
          <span className="texto-suave">{titulo} · meta {formatarLitros(meta)}</span>
        </div>
        <div className="grafico" style={{ ...colunas, gap: periodo === 'semana' ? 10 : 3, position: 'relative' }}>
          <div
            aria-hidden
            style={{
              position: 'absolute', left: 0, right: 0, bottom: `${(meta / maior) * 100}%`,
              borderTop: '1.5px dashed var(--rosa-forte)', opacity: 0.5,
            }}
          />
          {totais.map((t) => (
            <div
              key={t.iso}
              className="barra"
              title={`${t.d.getDate()}/${t.d.getMonth() + 1}: ${formatarLitros(t.ml)}`}
              style={{
                height: `${Math.max(3, (t.ml / maior) * 100)}%`,
                background: t.iso === hoje ? 'var(--lagoa)' : t.iso > hoje ? 'var(--cinza)' : t.ml >= meta ? 'var(--menta)' : 'var(--aqua)',
              }}
            />
          ))}
        </div>
        <div className="legenda" style={{ ...colunas, gap: periodo === 'semana' ? 10 : 3 }}>
          {totais.map((t, i) => (
            <span key={t.iso} style={t.iso === hoje ? { color: 'var(--tinta)', fontWeight: 800 } : undefined}>
              {periodo === 'semana' ? DIAS_CURTOS[i] : t.d.getDate() % 5 === 0 || t.d.getDate() === 1 ? t.d.getDate() : ''}
            </span>
          ))}
        </div>
      </section>

      <div className="numeros">
        <div className="numero-card">
          <strong>{formatarLitros(media)}</strong>
          <span>média por dia</span>
        </div>
        <div className="numero-card">
          <strong>{diasMeta}</strong>
          <span>{diasMeta === 1 ? 'dia com a meta batida' : 'dias com a meta batida'}</span>
        </div>
      </div>
    </main>
  );
}
