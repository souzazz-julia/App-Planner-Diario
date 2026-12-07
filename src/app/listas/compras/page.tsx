'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { IconeCheck, IconeLapis, IconeLixo, IconeMais, IconeSacola, IconeVoltar } from '@/components/Icones';
import { LOCAIS_COMPRA } from '@/lib/listas';
import { type ItemCompra, novoId, usePlanner } from '@/lib/store';

const COR = '#FFE3A3';

export default function Compras() {
  const { dados, pronto, atualizar } = usePlanner();
  const [rascunho, setRascunho] = useState('');
  const [local, setLocal] = useState(LOCAIS_COMPRA[0]);
  const [aberto, setAberto] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [qtd, setQtd] = useState('');

  if (!pronto) return <main className="carregando" />;

  const compras = dados.compras;
  const faltam = compras.filter((c) => !c.feito);
  const carrinho = compras.filter((c) => c.feito);
  const locais = [...LOCAIS_COMPRA, ...new Set(faltam.map((c) => c.local).filter((l) => !LOCAIS_COMPRA.includes(l)))];

  const mudar = (id: string, mudanca: Partial<ItemCompra>) =>
    atualizar((d) => ({ ...d, compras: d.compras.map((c) => (c.id === id ? { ...c, ...mudanca } : c)) }));

  const adicionar = (e: FormEvent) => {
    e.preventDefault();
    const t = rascunho.trim();
    if (!t) return;
    atualizar((d) => ({ ...d, compras: [...d.compras, { id: novoId(), texto: t, qtd: '', local, feito: false }] }));
    setRascunho('');
  };

  const alternar = (c: ItemCompra) => {
    if (editando === c.id) setEditando(null);
    setAberto(null);
    mudar(c.id, { feito: !c.feito });
  };

  const comecarEdicao = (c: ItemCompra) => {
    setTexto(c.texto);
    setQtd(c.qtd);
    setEditando(c.id);
  };

  const salvarEdicao = (c: ItemCompra) => {
    const t = texto.trim();
    if (!t) return;
    mudar(c.id, { texto: t, qtd: qtd.trim() });
    setEditando(null);
  };

  const apagar = (c: ItemCompra) => {
    if (!confirm(`Apagar "${c.texto}" da lista?`)) return;
    atualizar((d) => ({ ...d, compras: d.compras.filter((x) => x.id !== c.id) }));
  };

  const limparCarrinho = () => {
    if (!confirm('Tirar da lista tudo o que já está no carrinho?')) return;
    atualizar((d) => ({ ...d, compras: d.compras.filter((x) => !x.feito) }));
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
          <IconeSacola tamanho={28} />
        </span>
        <div>
          <h1 className="titulo-tela">Compras</h1>
          <span className="texto-suave" style={{ fontSize: 13 }}>
            {faltam.length === 0 ? 'Nada para comprar' : `${faltam.length} para comprar`}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <form className="adicionar-lista" onSubmit={adicionar}>
          <input
            className="entrada"
            value={rascunho}
            onChange={(e) => setRascunho(e.target.value)}
            placeholder={`Adicionar em ${local}`}
            aria-label="Item para comprar"
            enterKeyHint="done"
          />
          <button type="submit" className="botao-icone" style={{ background: 'var(--tinta)', color: '#FFFFFF', width: 48, height: 48 }} aria-label="Adicionar" disabled={!rascunho.trim()}>
            <IconeMais tamanho={22} />
          </button>
        </form>
        <div className="fichas" role="group" aria-label="Onde comprar">
          {LOCAIS_COMPRA.map((l) => (
            <button
              key={l}
              className={`ficha${local === l ? ' on' : ''}`}
              style={local === l ? { background: COR } : undefined}
              aria-pressed={local === l}
              onClick={() => setLocal(l)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {compras.length === 0 && (
        <p className="vazio">Sua lista está vazia. Escreva o que precisa comprar e toque no +.</p>
      )}
      {compras.length > 0 && faltam.length === 0 && <p className="vazio">Tudo comprado!</p>}

      {locais.map((l) => {
        const itens = faltam.filter((c) => c.local === l);
        if (itens.length === 0) return null;
        return (
          <section key={l} className="grupo-caixa" aria-label={l}>
            <div className="grupo-titulo" style={{ justifyContent: 'space-between' }}>
              <h2>{l}</h2>
              <span className="texto-suave">{itens.length === 1 ? '1 item' : `${itens.length} itens`}</span>
            </div>
            <div className="lista-compras">
              {itens.map((c) => {
                const abrir = aberto === c.id;
                if (editando === c.id) {
                  return (
                    <div key={c.id} className="item-compra editando">
                      <div className="edicao-compra">
                        <input className="entrada menor" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Nome do item" autoFocus />
                        <input className="entrada menor" value={qtd} onChange={(e) => setQtd(e.target.value)} aria-label="Quantidade" placeholder="Qtd." />
                      </div>
                      <div className="acoes">
                        <button className="acao" style={{ background: 'var(--tinta)', color: '#FFFFFF' }} disabled={!texto.trim()} onClick={() => salvarEdicao(c)}>
                          Salvar
                        </button>
                        <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => setEditando(null)}>Cancelar</button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={c.id} className="item-compra">
                    <div className="linha-compra">
                      <button className="texto-compra" aria-expanded={abrir} onClick={() => setAberto(abrir ? null : c.id)}>
                        {c.texto}
                      </button>
                      {c.qtd && <span className="qtd">{c.qtd}</span>}
                      <button className="check" aria-label={`Comprei: ${c.texto}`} onClick={() => alternar(c)}>
                        <span />
                      </button>
                    </div>
                    {abrir && (
                      <div className="detalhes-compra">
                        <div className="fichas" role="group" aria-label="Mover para">
                          {LOCAIS_COMPRA.filter((x) => x !== c.local).map((x) => (
                            <button key={x} className="ficha" onClick={() => { mudar(c.id, { local: x }); setAberto(null); }}>
                              Mover para {x}
                            </button>
                          ))}
                        </div>
                        <div className="acoes">
                          <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => comecarEdicao(c)}><IconeLapis /> Editar</button>
                          <button className="acao" style={{ background: 'var(--cinza)' }} onClick={() => apagar(c)}><IconeLixo /> Apagar</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {carrinho.length > 0 && (
        <section className="grupo-caixa" aria-label="No carrinho">
          <div className="grupo-titulo" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ color: 'var(--suave)' }}>No carrinho ({carrinho.length})</h2>
            <button className="acao" style={{ background: 'var(--cinza)' }} onClick={limparCarrinho}>Limpar comprados</button>
          </div>
          <div className="lista-compras" style={{ background: 'var(--cinza)', borderColor: 'var(--cinza)' }}>
            {carrinho.map((c) => (
              <div key={c.id} className="item-compra">
                <div className="linha-compra" style={{ color: 'var(--suave)' }}>
                  <span className="texto-compra" style={{ textDecoration: 'line-through' }}>{c.texto}</span>
                  {c.qtd && <span className="qtd">{c.qtd}</span>}
                  <button className="check" aria-label={`Tirar do carrinho: ${c.texto}`} onClick={() => alternar(c)}>
                    <span className="on"><IconeCheck /></span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
