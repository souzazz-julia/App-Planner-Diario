'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { IconeCheck, IconeClaquete, IconeDado, IconeLapis, IconeLixo, IconeMais, IconeVoltar } from '@/components/Icones';
import { type Midia, type StatusMidia, type TipoMidia, novoId, usePlanner } from '@/lib/store';

const COR = '#CBB7F5';

const ABAS: { valor: StatusMidia; rotulo: string }[] = [
  { valor: 'quero', rotulo: 'Quero ver' },
  { valor: 'vendo', rotulo: 'Vendo' },
  { valor: 'vi', rotulo: 'Já vi' },
];

const TIPOS: { valor: TipoMidia; rotulo: string; cor: string }[] = [
  { valor: 'filme', rotulo: 'Filme', cor: '#EFE8FC' },
  { valor: 'serie', rotulo: 'Série', cor: '#DDF3F6' },
];

const rotuloTipo = (t: TipoMidia) => TIPOS.find((x) => x.valor === t)!;

export default function PaginaMidia() {
  const { dados, pronto, atualizar } = usePlanner();
  const [aba, setAba] = useState<StatusMidia>('quero');
  const [rascunho, setRascunho] = useState('');
  const [tipoNovo, setTipoNovo] = useState<TipoMidia>('filme');
  const [aberto, setAberto] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState({ titulo: '', tipo: 'filme' as TipoMidia, onde: '', obs: '' });
  const [sorteado, setSorteado] = useState<string | null>(null);

  if (!pronto) return <main className="carregando" />;

  const midias = dados.midias;
  const quantas = (s: StatusMidia) => midias.filter((m) => m.status === s).length;
  const lista = midias.filter((m) => m.status === aba);
  const paraVer = midias.filter((m) => m.status === 'quero');
  const escolhida = midias.find((m) => m.id === sorteado && m.status === 'quero');

  const mudar = (id: string, mudanca: Partial<Midia>) =>
    atualizar((d) => ({ ...d, midias: d.midias.map((m) => (m.id === id ? { ...m, ...mudanca } : m)) }));

  const adicionar = (e: FormEvent) => {
    e.preventDefault();
    const t = rascunho.trim();
    if (!t) return;
    const nova: Midia = { id: novoId(), titulo: t, tipo: tipoNovo, onde: '', obs: '', status: 'quero', nota: 0 };
    atualizar((d) => ({ ...d, midias: [nova, ...d.midias] }));
    setRascunho('');
    setAba('quero');
  };

  const sortear = () => {
    if (paraVer.length === 0) return;
    const outras = paraVer.length > 1 ? paraVer.filter((m) => m.id !== sorteado) : paraVer;
    setSorteado(outras[Math.floor(Math.random() * outras.length)].id);
  };

  const alternarVisto = (m: Midia) => {
    setAberto(null);
    setEditando(null);
    mudar(m.id, { status: m.status === 'vi' ? 'quero' : 'vi' });
  };

  const comecarEdicao = (m: Midia) => {
    setForm({ titulo: m.titulo, tipo: m.tipo, onde: m.onde, obs: m.obs });
    setEditando(m.id);
  };

  const salvarEdicao = (m: Midia) => {
    const titulo = form.titulo.trim();
    if (!titulo) return;
    mudar(m.id, { titulo, tipo: form.tipo, onde: form.onde.trim(), obs: form.obs.trim() });
    setEditando(null);
  };

  const apagar = (m: Midia) => {
    if (!confirm(`Apagar "${m.titulo}"?`)) return;
    atualizar((d) => ({ ...d, midias: d.midias.filter((x) => x.id !== m.id) }));
  };

  return (
    <main className="tela">
      <div className="linha-topo">
        <Link href="/" className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Voltar para Hoje">
          <IconeVoltar />
        </Link>
      </div>

      <div className="cabecalho-lista">
        <span className="bola-grande" style={{ background: COR }}>
          <IconeClaquete tamanho={28} />
        </span>
        <div>
          <h1 className="titulo-tela">Mídia</h1>
          <span className="texto-suave" style={{ fontSize: 13 }}>
            {quantas('quero')} para ver · {quantas('vi')} {quantas('vi') === 1 ? 'visto' : 'vistos'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <form className="adicionar-lista" onSubmit={adicionar}>
          <input
            className="entrada"
            value={rascunho}
            onChange={(e) => setRascunho(e.target.value)}
            placeholder={tipoNovo === 'filme' ? 'Adicionar filme' : 'Adicionar série'}
            aria-label="Nome do filme ou série"
            enterKeyHint="done"
          />
          <button type="submit" className="botao-icone" style={{ background: 'var(--tinta)', color: '#FFFFFF', width: 48, height: 48 }} aria-label="Adicionar" disabled={!rascunho.trim()}>
            <IconeMais tamanho={22} />
          </button>
        </form>
        <div className="fichas" role="group" aria-label="Tipo">
          {TIPOS.map((t) => (
            <button
              key={t.valor}
              className={`ficha${tipoNovo === t.valor ? ' on' : ''}`}
              style={tipoNovo === t.valor ? { background: COR } : undefined}
              aria-pressed={tipoNovo === t.valor}
              onClick={() => setTipoNovo(t.valor)}
            >
              {t.rotulo}
            </button>
          ))}
        </div>
      </div>

      {paraVer.length > 0 && (
        <button className="botao-sortear" style={{ background: '#EFE8FC', borderColor: '#A58BE0' }} onClick={sortear}>
          <IconeDado /> {escolhida ? 'Sortear outro' : 'O que eu vejo hoje?'}
        </button>
      )}
      {escolhida && (
        <div className="sorteado" style={{ background: COR }}>
          <span style={{ fontSize: 12, fontWeight: 800 }}>Sorteado para hoje</span>
          <strong>{escolhida.titulo}</strong>
          <span style={{ fontSize: 13, fontWeight: 700 }}>
            {rotuloTipo(escolhida.tipo).rotulo}
            {escolhida.onde && ` · ${escolhida.onde}`}
          </span>
        </div>
      )}

      <div className="alternador" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }} role="group" aria-label="Ver">
        {ABAS.map((a) => (
          <button
            key={a.valor}
            className={aba === a.valor ? 'on' : ''}
            style={aba === a.valor ? { background: '#FFFFFF' } : undefined}
            aria-pressed={aba === a.valor}
            onClick={() => { setAba(a.valor); setAberto(null); setEditando(null); }}
          >
            {a.rotulo} ({quantas(a.valor)})
          </button>
        ))}
      </div>

      {lista.length === 0 && (
        <p className="vazio">
          {midias.length === 0
            ? 'Escreva o nome de um filme ou série que você quer ver e toque no +.'
            : aba === 'vendo'
              ? 'Nada em andamento. Abra um título em "Quero ver" e toque em Comecei a ver.'
              : 'Nada aqui ainda.'}
        </p>
      )}

      {lista.length > 0 && (
        <div className="lista-itens">
          {lista.map((m) => {
            const visto = m.status === 'vi';
            const tipo = rotuloTipo(m.tipo);
            if (editando === m.id) {
              return (
                <div key={m.id} className="item-lista editando">
                  <input className="entrada menor" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} aria-label="Nome" autoFocus />
                  <div className="fichas" role="group" aria-label="Tipo">
                    {TIPOS.map((t) => (
                      <button
                        key={t.valor}
                        className={`ficha${form.tipo === t.valor ? ' on' : ''}`}
                        style={form.tipo === t.valor ? { background: COR } : undefined}
                        aria-pressed={form.tipo === t.valor}
                        onClick={() => setForm({ ...form, tipo: t.valor })}
                      >
                        {t.rotulo}
                      </button>
                    ))}
                  </div>
                  <input className="entrada menor" value={form.onde} onChange={(e) => setForm({ ...form, onde: e.target.value })} aria-label="Onde ver" placeholder="Onde ver (Netflix, cinema...)" />
                  <input className="entrada menor" value={form.obs} onChange={(e) => setForm({ ...form, obs: e.target.value })} aria-label="Observação" placeholder="Observação (quem indicou, em que parei...)" />
                  <div className="acoes">
                    <button className="acao" style={{ background: 'var(--tinta)', color: '#FFFFFF' }} disabled={!form.titulo.trim()} onClick={() => salvarEdicao(m)}>
                      Salvar
                    </button>
                    <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </div>
              );
            }
            const abrir = aberto === m.id;
            return (
              <div key={m.id} className="item-lista">
                <div className="linha-item">
                  <button className="texto-item midia" aria-expanded={abrir} onClick={() => setAberto(abrir ? null : m.id)}>
                    <span>{m.titulo}</span>
                    <span className="selos-midia">
                      <span className="selo" style={{ background: tipo.cor }}>{tipo.rotulo}</span>
                      {m.onde && <span className="texto-suave">{m.onde}</span>}
                      {visto && m.nota > 0 && <span className="coracoes" aria-label={`Nota ${m.nota} de 5`}>{'♥'.repeat(m.nota)}</span>}
                    </span>
                  </button>
                  <button
                    className="check"
                    aria-pressed={visto}
                    aria-label={visto ? `Voltar para quero ver: ${m.titulo}` : `Marcar como visto: ${m.titulo}`}
                    onClick={() => alternarVisto(m)}
                  >
                    <span className={visto ? 'on' : ''}>{visto && <IconeCheck />}</span>
                  </button>
                </div>
                {abrir && (
                  <div className="detalhes-item">
                    {m.obs && <span className="nota">{m.obs}</span>}
                    {visto && (
                      <div className="nota-coracoes" role="group" aria-label="Sua nota">
                        <span className="texto-suave">Sua nota</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            aria-label={`${n} de 5`}
                            aria-pressed={m.nota === n}
                            className={n <= m.nota ? 'on' : ''}
                            onClick={() => mudar(m.id, { nota: m.nota === n ? 0 : n })}
                          >
                            ♥
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="acoes" style={{ flexWrap: 'wrap' }}>
                      {m.status === 'quero' && (
                        <button className="acao" style={{ background: '#EFE8FC' }} onClick={() => { mudar(m.id, { status: 'vendo' }); setAberto(null); }}>
                          Comecei a ver
                        </button>
                      )}
                      {m.status === 'vendo' && (
                        <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => { mudar(m.id, { status: 'quero' }); setAberto(null); }}>
                          Voltar para quero ver
                        </button>
                      )}
                      <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => comecarEdicao(m)}><IconeLapis /> Editar</button>
                      <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => apagar(m)}><IconeLixo /> Apagar</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
