'use client';

import { useState } from 'react';
import CabecalhoFinancas from '@/components/CabecalhoFinancas';
import GavetaGasto from '@/components/GavetaGasto';
import SeletorMes from '@/components/SeletorMes';
import { dataCurta, deIso, isoDia } from '@/lib/datas';
import { comprasDaFatura, corDaCategoria, diaNoMes, dinheiro, mesDe, nomeDoMes, somar, somarMeses, type Ocorrencia } from '@/lib/financas';
import { type Financas, type Lancamento, useAgora, usePlanner } from '@/lib/store';

type Ordem = 'recentes' | 'antigas' | 'maior' | 'menor' | 'nome' | 'categoria';

const ORDENS: [Ordem, string][] = [
  ['recentes', 'Mais recentes'],
  ['antigas', 'Mais antigas'],
  ['maior', 'Maior valor'],
  ['menor', 'Menor valor'],
  ['nome', 'Nome A–Z'],
  ['categoria', 'Categoria'],
];

export default function Cartao() {
  const { dados, pronto, atualizar, mesFinancas, escolherMes } = usePlanner();
  const agora = useAgora(60000);
  const [editando, setEditando] = useState<{ lanc: Lancamento; mes: string } | null>(null);
  const [ordem, setOrdem] = useState<Ordem>('recentes');

  if (!pronto || !agora) return <main className="carregando" />;

  const f = dados.financas;
  const mes = mesFinancas ?? mesDe(isoDia(agora));
  const compras = comprasDaFatura(f, mes);
  const total = somar(compras);
  const porData = (a: Ocorrencia, b: Ocorrencia) => b.dia.localeCompare(a.dia);
  const ordenadas = [...compras].sort((a, b) => {
    switch (ordem) {
      case 'antigas': return -porData(a, b);
      case 'maior': return b.valor - a.valor || porData(a, b);
      case 'menor': return a.valor - b.valor || porData(a, b);
      case 'nome': return a.descricao.localeCompare(b.descricao, 'pt-BR') || porData(a, b);
      case 'categoria': return a.categoria.localeCompare(b.categoria, 'pt-BR') || porData(a, b);
      default: return porData(a, b);
    }
  });
  const paga = f.faturasPagas.includes(mes);
  const vence = diaNoMes(mes, f.cartao.vencimento);
  const mesFecha = f.cartao.vencimento > f.cartao.fechamento ? mes : somarMeses(mes, -1);
  const fecha = diaNoMes(mesFecha, f.cartao.fechamento);

  const alternarPaga = () =>
    atualizar((d) => ({
      ...d,
      financas: {
        ...d.financas,
        faturasPagas: paga ? d.financas.faturasPagas.filter((m) => m !== mes) : [...d.financas.faturasPagas, mes],
      },
    }));

  const salvarDias = (cartao: Financas['cartao']) => atualizar((d) => ({ ...d, financas: { ...d.financas, cartao } }));

  return (
    <main className="tela">
      <CabecalhoFinancas titulo="Cartão" />
      <SeletorMes mes={mes} trocar={(n) => escolherMes(somarMeses(mes, n))} />

      <section className="card" style={{ background: 'var(--aqua)', borderRadius: 24, padding: 18 }} aria-label="Fatura">
        <span className="texto-suave" style={{ color: 'var(--tinta)' }}>Fatura que vence em {nomeDoMes(mes)}</span>
        <div className="sobra">{dinheiro(total)}</div>
        <span className="texto-suave" style={{ color: 'var(--tinta)' }}>
          Fecha em {dataCurta(deIso(fecha))} · vence em {dataCurta(deIso(vence))}
        </span>
        {total > 0 && (
          <button
            className="botao-secundario"
            style={{ height: 44, background: paga ? 'var(--menta)' : '#FFFFFF' }}
            aria-pressed={paga}
            onClick={alternarPaga}
          >
            {paga ? 'Fatura paga' : 'Marcar como paga'}
          </button>
        )}
      </section>

      <h2 style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 800 }}>Compras desta fatura</h2>
      {compras.length === 0 && (
        <p className="vazio">Nenhuma compra nesta fatura. Ao anotar um gasto, ligue a chave &quot;Foi no cartão&quot;.</p>
      )}
      {compras.length > 1 && (
        <div className="fichas" role="group" aria-label="Ordenar compras">
          {ORDENS.map(([valor, rotulo]) => (
            <button
              key={valor}
              className={`ficha${ordem === valor ? ' on' : ''}`}
              style={{ height: 36, ...(ordem === valor ? { background: 'var(--aqua)' } : {}) }}
              aria-pressed={ordem === valor}
              onClick={() => setOrdem(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}
      {compras.length > 0 && (
        <div className="lista-itens">
          {ordenadas.map((o) => (
            <div key={o.chave} className="item-lista">
              <div className="linha-item" style={{ gap: 10 }}>
                <span className="bola-cat" aria-hidden style={{ background: corDaCategoria(o.categoria) }}>
                  {o.descricao.charAt(0).toUpperCase()}
                </span>
                <button className="texto-lanc" onClick={() => setEditando({ lanc: o.lanc, mes: o.mes })}>
                  <strong>{o.descricao}</strong>
                  <span>
                    {dataCurta(deIso(o.dia))} · {o.categoria}
                    {o.parcela ? ` · parcela ${o.parcela}` : ''}
                  </span>
                </button>
                <div className="valor-lanc">
                  <strong>{dinheiro(o.valor)}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfigCartao key={`${f.cartao.fechamento}-${f.cartao.vencimento}`} cartao={f.cartao} salvar={salvarDias} />

      {editando && (
        <GavetaGasto key={`${editando.lanc.id}@${editando.mes}`} inicial={editando.lanc} mes={editando.mes} onFechar={() => setEditando(null)} />
      )}
    </main>
  );
}

/** Dias em que a fatura fecha e vence. Salva ao sair do campo. */
function ConfigCartao({ cartao, salvar }: { cartao: Financas['cartao']; salvar: (c: Financas['cartao']) => void }) {
  const [fecha, setFecha] = useState(String(cartao.fechamento));
  const [vence, setVence] = useState(String(cartao.vencimento));

  const dia = (t: string, antigo: number) => {
    const n = Math.floor(Number(t));
    return n >= 1 && n <= 31 ? n : antigo;
  };
  const confirmar = () => salvar({ fechamento: dia(fecha, cartao.fechamento), vencimento: dia(vence, cartao.vencimento) });

  return (
    <section className="card-branco" aria-label="Dias do cartão">
      <h2>Dias do cartão</h2>
      <div className="duas-colunas">
        <label className="campo">
          <span>Fecha no dia</span>
          <input className="entrada menor" type="number" inputMode="numeric" min={1} max={31} value={fecha} onChange={(e) => setFecha(e.target.value)} onBlur={confirmar} />
        </label>
        <label className="campo">
          <span>Vence no dia</span>
          <input className="entrada menor" type="number" inputMode="numeric" min={1} max={31} value={vence} onChange={(e) => setVence(e.target.value)} onBlur={confirmar} />
        </label>
      </div>
    </section>
  );
}
