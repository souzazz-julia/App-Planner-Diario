'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import CabecalhoFinancas from '@/components/CabecalhoFinancas';
import GavetaGasto from '@/components/GavetaGasto';
import SeletorMes from '@/components/SeletorMes';
import { dataCurta, deIso, isoDia } from '@/lib/datas';
import { alternarPago, corDaCategoria, dinheiro, mesDe, paraCampo, paraSaldo, saldosAte, somarMeses, type LinhaMes } from '@/lib/financas';
import { type Lancamento, useAgora, usePlanner } from '@/lib/store';

type Filtro = 'todos' | 'pagos' | 'apagar';
type Tipo = 'debitos' | 'creditos' | 'transferencias';

export default function Mes() {
  const router = useRouter();
  const { dados, pronto, atualizar, mesFinancas, escolherMes } = usePlanner();
  const agora = useAgora(60000);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [tipo, setTipo] = useState<Tipo | null>(null);
  const [editando, setEditando] = useState<{ lanc: Lancamento; mes: string } | null>(null);
  const [corrigindo, setCorrigindo] = useState(false);
  const [textoAbertura, setTextoAbertura] = useState('');

  if (!pronto || !agora) return <main className="carregando" />;

  const mes = mesFinancas ?? mesDe(isoDia(agora));
  const saldo = saldosAte(dados.financas, mes).get(mes)!;
  const { resumo, abertura, manual, fechamento } = saldo;
  const { entradas, gasto, aPagar } = resumo;

  // A barra mostra de onde veio o dinheiro: gasto, ainda vai gastar e o que fica
  const base = Math.max(abertura + entradas, gasto + aPagar);
  const pct = (v: number) => (base > 0 ? `${(Math.max(v, 0) / base) * 100}%` : '0%');

  const abrirCorrecao = () => {
    setTextoAbertura(paraCampo(abertura));
    setCorrigindo(true);
  };
  const novaAbertura = paraSaldo(textoAbertura);
  const guardarAbertura = (valor: number | null) => {
    atualizar((d) => {
      const aberturas = { ...d.financas.aberturas };
      if (valor === null) delete aberturas[mes];
      else aberturas[mes] = valor;
      return { ...d, financas: { ...d.financas, aberturas } };
    });
    setCorrigindo(false);
  };

  // Débitos: o que sai (inclui a fatura do cartão). Créditos: o que entra.
  // Transferências entre contas só aparecem sem filtro ou no filtro delas.
  const linhas = resumo.linhas.filter((l) => {
    if (tipo === 'transferencias') return !!l.transferencia;
    if (l.transferencia) return filtro === 'todos' && tipo === null;
    if (filtro === 'pagos' && !l.pago) return false;
    if (filtro === 'apagar' && l.pago) return false;
    if (tipo === 'creditos') return l.tipo === 'entrada';
    if (tipo === 'debitos') return l.tipo !== 'entrada';
    return true;
  });

  const alternar = (l: LinhaMes) => atualizar((d) => ({ ...d, financas: alternarPago(d.financas, l, mes) }));
  const abrir = (l: LinhaMes) => (l.lanc ? setEditando({ lanc: l.lanc, mes }) : router.push('/financas/cartao'));

  // Entrada que já caiu não precisa de aviso; só as que ainda vão chegar
  const rotuloStatus = (l: LinhaMes) => (l.tipo === 'entrada' ? 'vai receber' : l.pago ? 'pago' : 'vai pagar');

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
          <span className="texto-suave">Saldo no fim do mês</span>
        </div>
        <div className={`sobra${fechamento < 0 ? ' negativa' : ''}`}>{dinheiro(fechamento)}</div>
        {!corrigindo ? (
          <button className="linha-abertura" onClick={abrirCorrecao}>
            <span>{manual ? 'Começou o mês com (ajustado)' : 'Começou o mês com'}</span>
            <strong>{dinheiro(abertura)}</strong>
            <span className="corrigir">Corrigir</span>
          </button>
        ) : (
          <div className="correcao-abertura">
            <label className="texto-suave" htmlFor="abertura">
              Quanto você tinha no banco no começo deste mês? O que for diferente do mês passado (rendimento, centavos) fica acertado.
            </label>
            <input
              id="abertura"
              className="entrada menor"
              inputMode="decimal"
              value={textoAbertura}
              onChange={(e) => setTextoAbertura(e.target.value)}
              placeholder="0,00"
            />
            <div className="fichas">
              <button
                className="ficha on"
                style={{ background: 'var(--menta)', height: 40, opacity: novaAbertura === null ? 0.5 : 1 }}
                disabled={novaAbertura === null}
                onClick={() => guardarAbertura(novaAbertura)}
              >
                Salvar
              </button>
              {manual && (
                <button className="ficha" style={{ height: 40 }} onClick={() => guardarAbertura(null)}>
                  Voltar ao automático
                </button>
              )}
              <button className="ficha" style={{ height: 40 }} onClick={() => setCorrigindo(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {!corrigindo && (
          <>
            <div className="linha-abertura" style={{ cursor: 'default' }}>
              <span>+ Entra no mês</span>
              <strong>{dinheiro(entradas)}</strong>
            </div>
            <div className="linha-abertura" style={{ cursor: 'default' }}>
              <span>− Sai no mês</span>
              <strong>{dinheiro(gasto + aPagar)}</strong>
            </div>
          </>
        )}
        <div
          className="barra-balanco"
          role="img"
          aria-label={`Já gastou ${dinheiro(gasto)}, ainda vai gastar ${dinheiro(aPagar)} e fica ${dinheiro(Math.max(fechamento, 0))}`}
        >
          <span style={{ width: pct(gasto), background: 'var(--lagoa)' }} />
          <span style={{ width: pct(aPagar), background: 'var(--lotus)' }} />
          <span style={{ width: pct(fechamento), background: 'var(--menta)' }} />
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
            <small><span className="ponto-legenda" style={{ background: 'var(--menta)' }} />Fica</small>
            <strong>{dinheiro(fechamento)}</strong>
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
      <div className="fichas" role="group" aria-label="Filtrar por débitos ou créditos">
        {(
          [
            ['debitos', 'Débitos', 'var(--lotus)'],
            ['creditos', 'Créditos', 'var(--aqua)'],
            ['transferencias', 'Transferências', 'var(--lirio)'],
          ] as [Tipo, string, string][]
        ).map(([valor, rotulo, cor]) => (
          <button
            key={valor}
            className={`ficha${tipo === valor ? ' on' : ''}`}
            style={{ height: 40, ...(tipo === valor ? { background: cor } : {}) }}
            aria-pressed={tipo === valor}
            onClick={() => setTipo(tipo === valor ? null : valor)}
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
                  <div className={`valor-lanc${l.tipo === 'entrada' && !l.transferencia ? ' recebe' : ''}`}>
                    <strong>
                      {l.transferencia ? '' : l.tipo === 'entrada' ? '+ ' : '− '}
                      {dinheiro(l.valor)}
                    </strong>
                    {!l.transferencia && (l.tipo !== 'entrada' || !l.pago) && (
                    <button
                      className="status-lanc"
                      style={{ background: l.pago ? 'var(--menta)' : l.tipo === 'entrada' ? '#FFE3A3' : 'var(--lotus)' }}
                      aria-label={`${l.titulo}: ${rotuloStatus(l)}. Toque para alterar`}
                      onClick={() => alternar(l)}
                    >
                      {rotuloStatus(l)}
                    </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editando && (
        <GavetaGasto key={`${editando.lanc.id}@${editando.mes}`} inicial={editando.lanc} mes={editando.mes} onFechar={() => setEditando(null)} />
      )}
    </main>
  );
}
