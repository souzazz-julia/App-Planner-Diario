'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dataPorExtenso, deIso, formatarDuracao, isoDia, paraMinutos } from '@/lib/datas';
import { type Item, usePlanner } from '@/lib/store';
import { alternarFeita, itensDoDia, repete, resumoRepeticao } from '@/lib/ocorrencias';
import { IconeCheck, IconePrazo, IconeRepetir } from './Icones';

/** Todas as tarefas, de todos os dias, agrupadas por dia. */
export default function ListaTarefas({ agora }: { agora: Date }) {
  const { dados, atualizar } = usePlanner();
  const router = useRouter();
  const [verFeitas, setVerFeitas] = useState(false);

  const hoje = isoDia(agora);
  const amanha = isoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1));

  const todas = dados.itens.filter((it) => it.tipo === 'tarefa');
  const avulsas = todas.filter((it) => !repete(it));
  const series = todas.filter(repete);
  // As que se repetem entram em "Hoje" só na ocorrência de hoje
  const deHoje = itensDoDia(series, hoje);
  const comHoje = [...avulsas, ...deHoje];
  const feitas = comHoje.filter((it) => it.feita).length;
  const lista = comHoje
    .filter((it) => verFeitas || !it.feita)
    .sort((a, b) => a.dia.localeCompare(b.dia) || paraMinutos(a.inicio) - paraMinutos(b.inicio));

  const nomeDoGrupo = (it: Item) => {
    if (it.dia < hoje && !it.feita) return 'Atrasadas';
    if (it.dia === hoje) return 'Hoje';
    if (it.dia === amanha) return 'Amanhã';
    const texto = dataPorExtenso(deIso(it.dia));
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  };

  const grupos: { nome: string; itens: Item[] }[] = [];
  for (const it of lista) {
    const nome = nomeDoGrupo(it);
    const g = grupos.find((x) => x.nome === nome);
    if (g) g.itens.push(it);
    else grupos.push({ nome, itens: [it] });
  }
  // "Atrasadas" sempre primeiro
  grupos.sort((a, b) => (a.nome === 'Atrasadas' ? -1 : b.nome === 'Atrasadas' ? 1 : 0));

  const marcarFeita = (it: Item) => atualizar((d) => alternarFeita(d, it.id, it.dia));

  if (todas.length === 0) {
    return <p className="vazio">Nenhuma tarefa ainda. Toque no + e escolha <strong>Tarefa</strong> para criar uma.</p>;
  }

  return (
    <>
      <div className="fichas">
        <button
          className={`ficha${verFeitas ? ' on' : ''}`}
          style={verFeitas ? { background: 'var(--lirio)' } : undefined}
          aria-pressed={verFeitas}
          onClick={() => setVerFeitas((v) => !v)}
        >
          Mostrar feitas ({feitas})
        </button>
      </div>

      {lista.length === 0 && avulsas.length + deHoje.length > 0 && <p className="vazio">Todas as tarefas estão feitas.</p>}

      {grupos.map((g) => (
        <section key={g.nome} className="grupo-caixa" aria-label={g.nome}>
          <div className="grupo-titulo">
            <h2 style={g.nome === 'Atrasadas' ? { color: 'var(--rosa-forte)' } : undefined}>{g.nome}</h2>
            <span className="texto-suave">{g.itens.length}</span>
          </div>
          {g.itens.map((it) => {
            const dur = paraMinutos(it.fim) - paraMinutos(it.inicio);
            const atrasada = it.dia < hoje && !it.feita;
            return (
              <div
                key={it.id}
                className="anotacao"
                style={{ background: it.feita ? 'var(--cinza)' : it.cor, color: it.feita ? 'var(--suave)' : 'var(--tinta)', flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <button
                  className="anotacao-texto"
                  style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}
                  aria-label={`Editar ${it.titulo}`}
                  onClick={() => router.push(`/novo?id=${it.id}&de=caixa&n=${Date.now()}`)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{it.titulo}{repete(it) && <IconeRepetir />}</span>
                  <span className="anotacao-meta" style={{ color: 'inherit' }}>
                    {atrasada && <span className="selo">{dataPorExtenso(deIso(it.dia)).split(',')[1].trim()}</span>}
                    <span>{it.inicio}–{it.fim} · {formatarDuracao(Math.max(dur, 0))}</span>
                    {it.prazo && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <IconePrazo /> prazo {it.prazo.slice(8, 10)}/{it.prazo.slice(5, 7)}
                      </span>
                    )}
                  </span>
                </button>
                <button
                  className="check"
                  aria-pressed={it.feita}
                  aria-label={it.feita ? `Desmarcar ${it.titulo}` : `Marcar como feita: ${it.titulo}`}
                  onClick={() => marcarFeita(it)}
                >
                  <span className={it.feita ? 'on' : ''}>{it.feita && <IconeCheck />}</span>
                </button>
              </div>
            );
          })}
        </section>
      ))}

      {series.length > 0 && (
        <section className="grupo-caixa" aria-label="Se repetem">
          <div className="grupo-titulo">
            <h2>Se repetem</h2>
            <span className="texto-suave">{series.length}</span>
          </div>
          {series.map((it) => (
            <button
              key={it.id}
              className="anotacao anotacao-texto"
              style={{ background: it.cor, display: 'flex', flexDirection: 'column', gap: 4 }}
              aria-label={`Editar ${it.titulo}`}
              onClick={() => router.push(`/novo?id=${it.id}&de=caixa&n=${Date.now()}`)}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{it.titulo} <IconeRepetir /></span>
              <span className="anotacao-meta" style={{ color: 'inherit' }}>
                {resumoRepeticao(it.repetir!)} · {it.inicio}–{it.fim}
              </span>
            </button>
          ))}
        </section>
      )}
    </>
  );
}
