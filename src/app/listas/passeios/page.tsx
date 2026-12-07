'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { IconeCheck, IconeDado, IconeLapis, IconeLixo, IconeLugar, IconeMais, IconeVoltar } from '@/components/Icones';
import { type CustoPasseio, type Passeio, novoId, usePlanner } from '@/lib/store';

const COR = '#BFE8C8';

const CUSTOS: { valor: Exclude<CustoPasseio, ''>; rotulo: string }[] = [
  { valor: 'gratis', rotulo: 'Grátis' },
  { valor: '$', rotulo: '$' },
  { valor: '$$', rotulo: '$$' },
  { valor: '$$$', rotulo: '$$$' },
];

/** Escolhe um item qualquer da lista. */
const sortearUm = <T,>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

const rotuloCusto = (c: CustoPasseio) => CUSTOS.find((x) => x.valor === c)?.rotulo ?? '';

export default function PaginaPasseios() {
  const { dados, pronto, atualizar } = usePlanner();
  const [aba, setAba] = useState<'quero' | 'fui'>('quero');
  const [rascunho, setRascunho] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState({ titulo: '', lugar: '', custo: '' as CustoPasseio, obs: '' });
  const [filtroCusto, setFiltroCusto] = useState<CustoPasseio>('');
  const [sorteado, setSorteado] = useState<string | null>(null);

  if (!pronto) return <main className="carregando" />;

  const passeios = dados.passeios;
  const quero = passeios.filter((p) => !p.feito);
  const fui = passeios.filter((p) => p.feito);
  const lista = aba === 'quero' ? quero : fui;
  // O sorteio respeita quanto você quer gastar ("Qualquer" = todos)
  const sorteaveis = quero.filter((p) => !filtroCusto || p.custo === filtroCusto);
  const escolhido = quero.find((p) => p.id === sorteado);

  const mudar = (id: string, mudanca: Partial<Passeio>) =>
    atualizar((d) => ({ ...d, passeios: d.passeios.map((p) => (p.id === id ? { ...p, ...mudanca } : p)) }));

  const adicionar = (e: FormEvent) => {
    e.preventDefault();
    const t = rascunho.trim();
    if (!t) return;
    const novo: Passeio = { id: novoId(), titulo: t, lugar: '', custo: '', obs: '', feito: false };
    atualizar((d) => ({ ...d, passeios: [novo, ...d.passeios] }));
    setRascunho('');
    setAba('quero');
  };

  const sortear = () => {
    if (sorteaveis.length === 0) return;
    const outros = sorteaveis.length > 1 ? sorteaveis.filter((p) => p.id !== sorteado) : sorteaveis;
    setSorteado(sortearUm(outros).id);
  };

  const alternarFeito = (p: Passeio) => {
    setAberto(null);
    setEditando(null);
    mudar(p.id, { feito: !p.feito });
  };

  const comecarEdicao = (p: Passeio) => {
    setForm({ titulo: p.titulo, lugar: p.lugar, custo: p.custo, obs: p.obs });
    setEditando(p.id);
  };

  const salvarEdicao = (p: Passeio) => {
    const titulo = form.titulo.trim();
    if (!titulo) return;
    mudar(p.id, { titulo, lugar: form.lugar.trim(), custo: form.custo, obs: form.obs.trim() });
    setEditando(null);
  };

  const apagar = (p: Passeio) => {
    if (!confirm(`Apagar "${p.titulo}"?`)) return;
    atualizar((d) => ({ ...d, passeios: d.passeios.filter((x) => x.id !== p.id) }));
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
          <IconeLugar tamanho={28} />
        </span>
        <div>
          <h1 className="titulo-tela">Passeios</h1>
          <span className="texto-suave" style={{ fontSize: 13 }}>
            {quero.length} para fazer · {fui.length} {fui.length === 1 ? 'feito' : 'feitos'}
          </span>
        </div>
      </div>

      <form className="adicionar-lista" onSubmit={adicionar}>
        <input
          className="entrada"
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          placeholder="Adicionar passeio"
          aria-label="Nome do passeio"
          enterKeyHint="done"
        />
        <button type="submit" className="botao-icone" style={{ background: 'var(--tinta)', color: '#FFFFFF', width: 48, height: 48 }} aria-label="Adicionar" disabled={!rascunho.trim()}>
          <IconeMais tamanho={22} />
        </button>
      </form>

      {quero.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="botao-sortear" style={{ background: '#E6F6EA', borderColor: '#6FBF86' }} disabled={sorteaveis.length === 0} onClick={sortear}>
            <IconeDado /> {escolhido ? 'Sortear outro' : 'Sortear um passeio'}
          </button>
          <div className="fichas" role="group" aria-label="Quanto quero gastar">
            {[{ valor: '' as CustoPasseio, rotulo: 'Qualquer' }, ...CUSTOS].map((c) => (
              <button
                key={c.rotulo}
                className={`ficha${filtroCusto === c.valor ? ' on' : ''}`}
                style={filtroCusto === c.valor ? { background: COR } : undefined}
                aria-pressed={filtroCusto === c.valor}
                onClick={() => { setFiltroCusto(c.valor); setSorteado(null); }}
              >
                {c.rotulo}
              </button>
            ))}
          </div>
          {sorteaveis.length === 0 && <span className="texto-suave" style={{ fontSize: 13 }}>Nenhum passeio com esse custo.</span>}
        </div>
      )}
      {escolhido && (
        <div className="sorteado" style={{ background: COR }}>
          <span style={{ fontSize: 12, fontWeight: 800 }}>Que tal hoje?</span>
          <strong>{escolhido.titulo}</strong>
          {(escolhido.lugar || escolhido.custo) && (
            <span style={{ fontSize: 13, fontWeight: 700 }}>
              {[escolhido.lugar, rotuloCusto(escolhido.custo)].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      )}

      <div className="alternador" role="group" aria-label="Ver">
        {([
          { valor: 'quero', rotulo: `Quero ir (${quero.length})` },
          { valor: 'fui', rotulo: `Já fui (${fui.length})` },
        ] as const).map((a) => (
          <button
            key={a.valor}
            className={aba === a.valor ? 'on' : ''}
            style={aba === a.valor ? { background: '#FFFFFF' } : undefined}
            aria-pressed={aba === a.valor}
            onClick={() => { setAba(a.valor); setAberto(null); setEditando(null); }}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {lista.length === 0 && (
        <p className="vazio">
          {passeios.length === 0 ? 'Escreva um passeio que você quer fazer e toque no +.' : 'Nada aqui ainda.'}
        </p>
      )}

      {lista.length > 0 && (
        <div className="lista-itens">
          {lista.map((p) => {
            if (editando === p.id) {
              return (
                <div key={p.id} className="item-lista editando">
                  <input className="entrada menor" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} aria-label="Nome" autoFocus />
                  <input className="entrada menor" value={form.lugar} onChange={(e) => setForm({ ...form, lugar: e.target.value })} aria-label="Onde fica" placeholder="Onde fica (bairro, cidade...)" />
                  <div className="fichas" role="group" aria-label="Custo">
                    {CUSTOS.map((c) => (
                      <button
                        key={c.valor}
                        className={`ficha${form.custo === c.valor ? ' on' : ''}`}
                        style={form.custo === c.valor ? { background: COR } : undefined}
                        aria-pressed={form.custo === c.valor}
                        onClick={() => setForm({ ...form, custo: form.custo === c.valor ? '' : c.valor })}
                      >
                        {c.rotulo}
                      </button>
                    ))}
                  </div>
                  <input className="entrada menor" value={form.obs} onChange={(e) => setForm({ ...form, obs: e.target.value })} aria-label="Observação" placeholder="Observação (com quem ir, o que levar...)" />
                  <div className="acoes">
                    <button className="acao" style={{ background: 'var(--tinta)', color: '#FFFFFF' }} disabled={!form.titulo.trim()} onClick={() => salvarEdicao(p)}>
                      Salvar
                    </button>
                    <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </div>
              );
            }
            const abrir = aberto === p.id;
            return (
              <div key={p.id} className="item-lista">
                <div className="linha-item">
                  <button className="texto-item midia" aria-expanded={abrir} onClick={() => setAberto(abrir ? null : p.id)}>
                    <span>{p.titulo}</span>
                    {(p.custo || p.lugar) && (
                      <span className="selos-midia">
                        {p.custo && <span className="selo" style={{ background: '#E6F6EA' }}>{rotuloCusto(p.custo)}</span>}
                        {p.lugar && <span className="texto-suave">{p.lugar}</span>}
                      </span>
                    )}
                  </button>
                  <button
                    className="check"
                    aria-pressed={p.feito}
                    aria-label={p.feito ? `Voltar para quero ir: ${p.titulo}` : `Marcar que fui: ${p.titulo}`}
                    onClick={() => alternarFeito(p)}
                  >
                    <span className={p.feito ? 'on' : ''}>{p.feito && <IconeCheck />}</span>
                  </button>
                </div>
                {abrir && (
                  <div className="detalhes-item">
                    {p.obs && <span className="nota">{p.obs}</span>}
                    <div className="acoes">
                      <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => comecarEdicao(p)}><IconeLapis /> Editar</button>
                      <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => apagar(p)}><IconeLixo /> Apagar</button>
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
