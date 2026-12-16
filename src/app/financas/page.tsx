'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import CabecalhoFinancas from '@/components/CabecalhoFinancas';
import GavetaGasto from '@/components/GavetaGasto';
import SeletorMes from '@/components/SeletorMes';
import { dataCurta, deIso, isoDia } from '@/lib/datas';
import { alternarPago, corDaCategoria, dinheiro, mesDe, resumoDoMes, somarMeses, type LinhaMes } from '@/lib/financas';
import { type Lancamento, useAgora, usePlanner } from '@/lib/store';

type Filtro = 'todos' | 'pagos' | 'apagar';

export default function Mes() {
  const router = useRouter();
  const { dados, pronto, atualizar, mesFinancas, escolherMes } = usePlanner();
  const agora = useAgora(60000);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [editando, setEditando] = useState<Lancamento | null>(null);

  if (!pronto || !agora) return <main className="carregando" />;

  const mes = mesFinancas ?? mesDe(isoDia(agora));
  const resumo = resumoDoMes(dados.financas, mes);
  const { entradas, gasto, aPagar, sobra } = resumo;

  // A barra mostra de onde veio o dinheiro: gasto, ainda vai gastar e o que sobra
  const base = Math.max(entradas, gasto + aPagar);
  const pct = (v: number) => (base > 0 ? `${(Math.max(v, 0) / base) * 100}%` : '0%');

  const linhas = resumo.linhas.filter((l) => (filtro === 'todos' ? true : filtro === 'pagos' ? l.pago : !l.pago));

  const alternar = (l: LinhaMes) => atualizar((d) => ({ ...d, financas: alternarPago(d.financas, l, mes) }));
  const abrir = (l: LinhaMes) => (l.lanc ? setEditando(l.lanc) : router.push('/financas/cartao'));

  const rotuloStatus = (l: LinhaMes) =>
    l.tipo === 'entrada' ? (l.pago ? 'recebido' : 'vai receber') : l.pago ? 'pago' : 'vai pagar';

  const filtros: [Filtro, string][] = [
    ['todos', 'Todos'],
    ['pagos', 'Pagos'],
    ['apagar', 'A pagar'],
  ];

  return (
    <main className="tela">
      <CabecalhoFinancas titulo="Mês" />
      <SeletorMes mes={mes} trocar={(n) => escolherMes(somarMeses(mes, n))} />

      <section className="card-branco" aria-label="Balanço do mês">
        <div className="cabecalho-card">
          <span className="texto-suave">Sobra do mês</span>
          <span className="etiqueta" style={{ background: 'var(--cinza)' }}>Entrou {dinheiro(entradas)}</span>
        </div>
        <div className={`sobra${sobra < 0 ? ' negativa' : ''}`}>{dinheiro(sobra)}</div>
        <div
          className="barra-balanco"
          role="img"
          aria-label={`Já gastou ${dinheiro(gasto)}, ainda vai gastar ${dinheiro(aPagar)} e sobra ${dinheiro(Math.max(sobra, 0))}`}
        >
          <span style={{ width: pct(gasto), background: 'var(--lagoa)' }} />
          <span style={{ width: pct(aPagar), background: 'var(--lotus)' }} />
          <span style={{ width: pct(sobra), background: 'var(--menta)' }} />
        </div>
        <div className="legenda-balanco">
          <div>
            <small><span className="ponto-legenda" style={{ background: 'var(--lagoa)' }} />Já gastei</small>
            <strong>{dinheiro(gasto)}</strong>
          </div>
          <div>
            <small><span className="ponto-legenda" style={{ background: 'var(--lotus)' }} />Vou gastar</small>
            <strong>{dinheiro(aPagar)}</strong>
          </div>
          <div>
            <small><span className="ponto-legenda" style={{ background: 'var(--menta)' }} />Sobra</small>
            <strong>{dinheiro(sobra)}</strong>
          </div>
        </div>
      </section>

      <div className="fichas" role="group" aria-label="Filtrar lançamentos">
        {filtros.map(([valor, rotulo]) => (
          <button
            key={valor}
            className={`ficha${filtro === valor ? ' on' : ''}`}
            style={{ height: 40, ...(filtro === valor ? { background: 'var(--menta)' } : {}) }}
            aria-pressed={filtro === valor}
            onClick={() => setFiltro(valor)}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {resumo.linhas.length === 0 && (
        <p className="vazio">Nada anotado neste mês. Toque no + para anotar um gasto ou uma entrada.</p>
      )}
      {resumo.linhas.length > 0 && linhas.length === 0 && <p className="vazio">Nada por aqui.</p>}

      {linhas.length > 0 && (
        <div className="lista-itens">
          {linhas.map((l) => {
            const dia = dataCurta(deIso(l.dia));
            return (
              <div key={l.chave} className="item-lista">
                <div className="linha-item" style={{ gap: 10 }}>
                  <span className="bola-cat" aria-hidden style={{ background: corDaCategoria(l.categoria) }}>
                    {l.titulo.charAt(0).toUpperCase()}
                  </span>
                  <button className="texto-lanc" onClick={() => abrir(l)}>
                    <strong>{l.titulo}</strong>
                    <span>
                      {dia} · {l.categoria}
                      {l.parcela ? ` · parcela ${l.parcela}` : l.lanc?.repete ? ' · todo mês' : ''}
                    </span>
                  </button>
                  <div className={`valor-lanc${l.tipo === 'entrada' ? ' entrada' : ''}`}>
                    <strong>
                      {l.tipo === 'entrada' ? '+ ' : '− '}
                      {dinheiro(l.valor)}
                    </strong>
                    <button
                      className="status-lanc"
                      style={{ background: l.pago ? 'var(--menta)' : l.tipo === 'entrada' ? '#FFE3A3' : 'var(--lotus)' }}
                      aria-label={`${l.titulo}: ${rotuloStatus(l)}. Toque para alterar`}
                      onClick={() => alternar(l)}
                    >
                      {rotuloStatus(l)}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editando && <GavetaGasto key={editando.id} inicial={editando} onFechar={() => setEditando(null)} />}
    </main>
  );
}
