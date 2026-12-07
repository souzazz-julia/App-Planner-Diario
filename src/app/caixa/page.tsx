'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { IconeCalendario, IconeCheck, IconeLapis, IconeLixo } from '@/components/Icones';
import ListaTarefas from '@/components/ListaTarefas';
import { isoDia } from '@/lib/datas';
import { itensDoDia, repete } from '@/lib/ocorrencias';
import { GRUPOS, grupoDe, haQuanto } from '@/lib/caixa';
import { type Anotacao, useAgora, usePlanner } from '@/lib/store';

type Filtro = 'todas' | 'triar' | 'rapidinhas' | 'pesadas';

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'triar', rotulo: 'Para triar' },
  { valor: 'rapidinhas', rotulo: 'Rapidinhas' },
  { valor: 'pesadas', rotulo: 'Pesadas' },
];

function passaNoFiltro(a: Anotacao, f: Filtro) {
  if (f === 'todas') return true;
  if (f === 'triar') return !a.esforco || !a.importancia;
  if (f === 'rapidinhas') return a.esforco === 'rapidinha';
  return a.esforco === 'pesada';
}

export default function Caixa() {
  const { dados, pronto, atualizar } = usePlanner();
  const agora = useAgora(60000);
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [aberta, setAberta] = useState<string | null>(null);
  const [aba, setAba] = useState<'anotacoes' | 'tarefas'>('anotacoes');
  const [editando, setEditando] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState('');
  const [verConcluidas, setVerConcluidas] = useState(false);
  // Anotações marcadas que ficam 2 s na tela, com o check, antes de sumir
  const [saindo, setSaindo] = useState<string[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const finalizar = useCallback(
    (id: string) =>
      atualizar((d) => ({ ...d, caixa: d.caixa.map((x) => (x.id === id ? { ...x, feita: new Date().toISOString() } : x)) })),
    [atualizar],
  );

  // Se sair da tela antes dos 2 s, conclui na hora o que estava marcado
  useEffect(() => {
    const pendentes = timers.current;
    return () => {
      Object.entries(pendentes).forEach(([id, t]) => {
        clearTimeout(t);
        finalizar(id);
      });
    };
  }, [finalizar]);

  if (!pronto || !agora) return <main className="carregando" />;

  const caixa = dados.caixa.filter((a) => !a.feita);
  const concluidas = dados.caixa
    .filter((a) => a.feita)
    .sort((a, b) => (b.feita ?? '').localeCompare(a.feita ?? ''));
  const paraTriar = caixa.filter((a) => !a.esforco || !a.importancia).length;
  const visiveis = caixa.filter((a) => passaNoFiltro(a, filtro));
  const tarefasPendentes =
    dados.itens.filter((it) => it.tipo === 'tarefa' && !repete(it) && !it.feita).length +
    itensDoDia(dados.itens.filter((it) => it.tipo === 'tarefa' && repete(it)), isoDia(agora)).filter((it) => !it.feita).length;

  const apagar = (a: Anotacao) => {
    if (!confirm('Apagar esta anotação?')) return;
    atualizar((d) => ({ ...d, caixa: d.caixa.filter((x) => x.id !== a.id) }));
  };
  const concluir = (a: Anotacao, feita: boolean) => {
    if (editando === a.id) setEditando(null);
    atualizar((d) => ({
      ...d,
      caixa: d.caixa.map((x) => (x.id === a.id ? { ...x, feita: feita ? new Date().toISOString() : undefined } : x)),
    }));
  };
  const marcar = (a: Anotacao) => {
    if (saindo.includes(a.id)) {
      // tocou de novo dentro dos 2 s: desfaz
      clearTimeout(timers.current[a.id]);
      delete timers.current[a.id];
      setSaindo((s) => s.filter((id) => id !== a.id));
      return;
    }
    if (editando === a.id) setEditando(null);
    setSaindo((s) => [...s, a.id]);
    timers.current[a.id] = setTimeout(() => {
      delete timers.current[a.id];
      finalizar(a.id);
      setSaindo((s) => s.filter((id) => id !== a.id));
    }, 2000);
  };

  const comecarEdicao = (a: Anotacao) => {
    setRascunho(a.texto);
    setEditando(a.id);
  };
  const salvarEdicao = (a: Anotacao) => {
    const t = rascunho.trim();
    if (!t) return;
    atualizar((d) => ({ ...d, caixa: d.caixa.map((x) => (x.id === a.id ? { ...x, texto: t } : x)) }));
    setEditando(null);
  };
  const limparConcluidas = () => {
    if (!confirm('Apagar todas as anotações concluídas?')) return;
    atualizar((d) => ({ ...d, caixa: d.caixa.filter((x) => !x.feita) }));
    setVerConcluidas(false);
  };
  const triarDeNovo = (a: Anotacao) =>
    atualizar((d) => ({ ...d, caixa: d.caixa.map((x) => (x.id === a.id ? { ...x, esforco: null, importancia: null } : x)) }));

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Caixa de entrada</h1>
      </div>

      <div className="alternador" role="group" aria-label="Ver">
        <button
          className={aba === 'anotacoes' ? 'on' : ''}
          style={aba === 'anotacoes' ? { background: 'var(--aqua)' } : undefined}
          aria-pressed={aba === 'anotacoes'}
          onClick={() => setAba('anotacoes')}
        >
          Anotações ({caixa.length})
        </button>
        <button
          className={aba === 'tarefas' ? 'on' : ''}
          style={aba === 'tarefas' ? { background: 'var(--lotus)' } : undefined}
          aria-pressed={aba === 'tarefas'}
          onClick={() => setAba('tarefas')}
        >
          Tarefas ({tarefasPendentes})
        </button>
      </div>

      {aba === 'tarefas' ? (
        <ListaTarefas agora={agora} />
      ) : caixa.length === 0 && concluidas.length === 0 ? (
        <p className="vazio">
          Sua caixa está vazia. Toque no + e escolha <strong>Anotar rápido</strong> para jogar aqui o que estiver na sua cabeça.
        </p>
      ) : (
        <>
          {paraTriar > 0 && (
            <Link href="/triagem" className="atalho-triagem">
              <span className="bola" aria-hidden>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 12h16" /></svg>
              </span>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <strong style={{ fontSize: 16 }}>{paraTriar} esperando triagem</strong>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Uma por vez, com calma</span>
              </span>
              <strong style={{ fontSize: 15 }}>Triar ›</strong>
            </Link>
          )}

          <div className="fichas" role="group" aria-label="Filtrar">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                className={`ficha${filtro === f.valor ? ' on' : ''}`}
                style={filtro === f.valor ? { background: 'var(--lirio)' } : undefined}
                aria-pressed={filtro === f.valor}
                onClick={() => setFiltro(f.valor)}
              >
                {f.rotulo}
              </button>
            ))}
          </div>

          {visiveis.length === 0 && (
            <p className="vazio">{caixa.length === 0 ? 'Tudo concluído por aqui!' : 'Nada aqui com esse filtro.'}</p>
          )}

          {GRUPOS.map((g) => {
            const itens = visiveis
              .filter((a) => grupoDe(a).q === g.q)
              .sort((a, b) => a.criada.localeCompare(b.criada));
            if (itens.length === 0) return null;
            return (
              <section key={g.q} className="grupo-caixa" aria-label={g.titulo}>
                <div className="grupo-titulo">
                  <span className="cor" style={{ background: g.cor }} />
                  <h2>{g.titulo}</h2>
                  <span className="texto-suave">{g.dica}</span>
                </div>
                {itens.map((a) => {
                  const triada = g.q !== 'triar';
                  const abrir = aberta === a.id;
                  const editar = editando === a.id;
                  const saiu = saindo.includes(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`anotacao${saiu ? ' saindo' : ''}`}
                      style={{ background: g.cor, borderColor: triada ? g.cor : 'var(--borda)' }}
                    >
                      {editar ? (
                        <>
                          <textarea
                            className="anotacao-edicao"
                            value={rascunho}
                            autoFocus
                            rows={2}
                            aria-label="Texto da anotação"
                            onChange={(e) => setRascunho(e.target.value)}
                          />
                          <div className="acoes">
                            <button className="acao" style={{ background: 'var(--tinta)', color: '#FFFFFF' }} disabled={!rascunho.trim()} onClick={() => salvarEdicao(a)}>
                              Salvar
                            </button>
                            <button className="acao" onClick={() => setEditando(null)}>Cancelar</button>
                          </div>
                        </>
                      ) : (
                        <div className="anotacao-linha">
                          <div className="anotacao-corpo">
                            <button
                              className="anotacao-texto"
                              style={saiu ? { textDecoration: 'line-through' } : undefined}
                              aria-expanded={abrir}
                              onClick={() => setAberta(abrir ? null : a.id)}
                            >
                              {a.texto}
                            </button>
                            <div className="anotacao-meta">
                              <span>{haQuanto(a.criada, agora)}</span>
                            </div>
                            {abrir && (
                              <div className="acoes" style={{ flexWrap: 'wrap' }}>
                                <button
                                  className="acao"
                                  onClick={() =>
                                    router.push(`/novo?tipo=tarefa&titulo=${encodeURIComponent(a.texto)}&anotacao=${a.id}&de=caixa&n=${Date.now()}`)
                                  }
                                >
                                  <IconeCalendario /> Agendar como tarefa
                                </button>
                                <button className="acao" onClick={() => comecarEdicao(a)}><IconeLapis /> Editar</button>
                                {triada && (
                                  <button className="acao" onClick={() => triarDeNovo(a)}>Triar de novo</button>
                                )}
                                <button className="acao" onClick={() => apagar(a)}><IconeLixo /> Apagar</button>
                              </div>
                            )}
                          </div>
                          <button
                            className="check"
                            aria-pressed={saiu}
                            aria-label={saiu ? `Desfazer: ${a.texto}` : `Concluir: ${a.texto}`}
                            onClick={() => marcar(a)}
                          >
                            <span className={saiu ? 'on' : ''}>{saiu && <IconeCheck />}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          })}

          {concluidas.length > 0 && (
            <section className="grupo-caixa" aria-label="Concluídas">
              <div className="acoes" style={{ justifyContent: 'space-between' }}>
                <button className="acao" style={{ background: 'var(--cinza)' }} aria-expanded={verConcluidas} onClick={() => setVerConcluidas(!verConcluidas)}>
                  {verConcluidas ? 'Esconder' : 'Mostrar'} concluídas ({concluidas.length})
                </button>
                {verConcluidas && (
                  <button className="acao" style={{ background: 'var(--cinza)' }} onClick={limparConcluidas}>
                    <IconeLixo /> Limpar
                  </button>
                )}
              </div>
              {verConcluidas &&
                concluidas.map((a) => (
                  <div key={a.id} className="anotacao" style={{ background: 'var(--cinza)', color: 'var(--suave)' }}>
                    <div className="anotacao-linha">
                      <div className="anotacao-corpo">
                        <span className="anotacao-texto" style={{ textDecoration: 'line-through' }}>{a.texto}</span>
                        <div className="anotacao-meta">
                          <span>concluída {haQuanto(a.feita!, agora)}</span>
                        </div>
                      </div>
                      <button className="check" aria-label={`Desmarcar: ${a.texto}`} onClick={() => concluir(a, false)}>
                        <span className="on"><IconeCheck /></span>
                      </button>
                    </div>
                  </div>
                ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}
