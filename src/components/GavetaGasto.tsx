'use client';

import { useState } from 'react';
import { isoDia } from '@/lib/datas';
import { CATEGORIAS, mesDe, paraCentavos } from '@/lib/financas';
import { type Lancamento, type TipoLancamento, novoId, usePlanner } from '@/lib/store';
import { IconeFechar, IconeLixo } from './Icones';

type Repeticao = 'nao' | 'mensal' | 'parcelas';

interface Props {
  /** Lançamento que está sendo editado; sem isso, cria um novo. */
  inicial?: Lancamento;
  onFechar: () => void;
  onSalvo?: () => void;
}

export default function GavetaGasto({ inicial, onFechar, onSalvo }: Props) {
  const { atualizar } = usePlanner();
  const [tipo, setTipo] = useState<TipoLancamento>(inicial?.tipo ?? 'saida');
  const [valor, setValor] = useState(inicial ? (inicial.valor / 100).toFixed(2).replace('.', ',') : '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [categoria, setCategoria] = useState(inicial && inicial.tipo === 'saida' ? inicial.categoria : CATEGORIAS[0].nome);
  const [dia, setDia] = useState(inicial?.dia ?? isoDia(new Date()));
  const [pago, setPago] = useState(inicial?.pago ?? true);
  const [cartao, setCartao] = useState(inicial?.cartao ?? false);
  const [repete, setRepete] = useState<Repeticao>(inicial?.repete?.tipo ?? 'nao');
  const [parcelas, setParcelas] = useState(inicial?.repete?.tipo === 'parcelas' ? String(inicial.repete.total) : '2');
  const [erro, setErro] = useState('');

  const saida = tipo === 'saida';
  const noCartao = saida && cartao;
  // Quem já se repete é marcado como pago mês a mês, na lista do mês
  const mostrarSituacao = !noCartao && !(inicial && inicial.repete);

  const salvar = () => {
    const centavos = paraCentavos(valor);
    if (centavos === null) return setErro('Escreva o valor, por exemplo 42,90');
    const total = Math.floor(Number(parcelas));
    if (repete === 'parcelas' && !(total >= 2 && total <= 60)) return setErro('Parcelas: de 2 a 60');
    if (!dia) return setErro('Escolha o dia');

    const estaPago = !noCartao && pago;
    const novo: Lancamento = {
      id: inicial?.id ?? novoId(),
      tipo,
      descricao: descricao.trim() || (saida ? categoria : 'Entrada'),
      valor: centavos,
      dia,
      categoria: saida ? categoria : 'Entrada',
      pago: estaPago,
      cartao: noCartao ? true : undefined,
      repete: repete === 'mensal' ? { tipo: 'mensal' } : repete === 'parcelas' ? { tipo: 'parcelas', total } : null,
      pagosEm: inicial?.pagosEm,
    };
    if (novo.repete && !inicial?.repete && estaPago) novo.pagosEm = [mesDe(dia)];
    if (!novo.repete) novo.pagosEm = undefined;

    atualizar((d) => ({
      ...d,
      financas: {
        ...d.financas,
        lancamentos: inicial
          ? d.financas.lancamentos.map((l) => (l.id === inicial.id ? novo : l))
          : [...d.financas.lancamentos, novo],
      },
    }));
    onSalvo?.();
    onFechar();
  };

  const apagar = () => {
    if (!inicial) return;
    const aviso = inicial.repete ? ' Ele some de todos os meses.' : '';
    if (!confirm(`Apagar "${inicial.descricao}"?${aviso}`)) return;
    atualizar((d) => ({
      ...d,
      financas: { ...d.financas, lancamentos: d.financas.lancamentos.filter((l) => l.id !== inicial.id) },
    }));
    onFechar();
  };

  return (
    <div className="fundo-escuro" role="dialog" aria-modal="true" aria-labelledby="titulo-gasto">
      <button className="fechar-area" aria-label="Fechar" onClick={onFechar} />
      <div className="gaveta" style={{ maxHeight: '92dvh', overflowY: 'auto' }}>
        <span className="alca" />
        <div className="cabecalho-card">
          <h2 id="titulo-gasto">{inicial ? 'Editar lançamento' : 'Anotar gasto'}</h2>
          <button className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Fechar" onClick={onFechar}>
            <IconeFechar />
          </button>
        </div>

        <div className="alternador" role="group" aria-label="Tipo">
          <button className={saida ? 'on' : ''} style={saida ? { background: 'var(--lotus)' } : undefined} aria-pressed={saida} onClick={() => setTipo('saida')}>
            Saída
          </button>
          <button className={!saida ? 'on' : ''} style={!saida ? { background: 'var(--menta)' } : undefined} aria-pressed={!saida} onClick={() => setTipo('entrada')}>
            Entrada
          </button>
        </div>

        <label className="campo">
          <span>{repete === 'parcelas' ? 'Valor de cada parcela' : 'Valor'}</span>
          <input
            className="entrada"
            inputMode="decimal"
            placeholder="R$ 0,00"
            autoFocus={!inicial}
            value={valor}
            onChange={(e) => {
              setValor(e.target.value);
              setErro('');
            }}
          />
        </label>

        <label className="campo">
          <span>O que foi?</span>
          <input
            className="entrada"
            placeholder={saida ? 'Por exemplo: mercado' : 'Por exemplo: salário'}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            enterKeyHint="done"
          />
        </label>

        {saida && (
          <div className="campo">
            <span className="rotulo">Categoria</span>
            <div className="fichas" role="group" aria-label="Categoria">
              {CATEGORIAS.map((c) => (
                <button
                  key={c.nome}
                  className={`ficha${categoria === c.nome ? ' on' : ''}`}
                  style={categoria === c.nome ? { background: c.cor } : undefined}
                  aria-pressed={categoria === c.nome}
                  onClick={() => setCategoria(c.nome)}
                >
                  {c.nome}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="campo">
          <span>{noCartao ? 'Dia da compra' : saida ? 'Dia (ou vencimento)' : 'Dia'}</span>
          <input type="date" className="entrada" value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>

        {mostrarSituacao && (
          <div className="alternador" role="group" aria-label="Situação">
            <button className={pago ? 'on' : ''} style={pago ? { background: 'var(--menta)' } : undefined} aria-pressed={pago} onClick={() => setPago(true)}>
              {saida ? 'Já paguei' : 'Já recebi'}
            </button>
            <button className={!pago ? 'on' : ''} style={!pago ? { background: 'var(--lotus)' } : undefined} aria-pressed={!pago} onClick={() => setPago(false)}>
              {saida ? 'Vou pagar' : 'Vou receber'}
            </button>
          </div>
        )}

        {saida && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span className="rotulo">Foi no cartão (entra na fatura)</span>
            <button
              type="button"
              role="switch"
              aria-checked={cartao}
              aria-label="Foi no cartão"
              className={`interruptor${cartao ? ' on' : ''}`}
              onClick={() => setCartao(!cartao)}
            >
              <span />
            </button>
          </div>
        )}

        <div className="campo">
          <span className="rotulo">Repete?</span>
          <div className="fichas" role="group" aria-label="Repetição">
            {(
              [
                ['nao', 'Não repete'],
                ['mensal', 'Todo mês'],
                ['parcelas', 'Parcelado'],
              ] as [Repeticao, string][]
            ).map(([valorRep, rotulo]) => (
              <button
                key={valorRep}
                className={`ficha${repete === valorRep ? ' on' : ''}`}
                style={repete === valorRep ? { background: 'var(--lirio)' } : undefined}
                aria-pressed={repete === valorRep}
                onClick={() => setRepete(valorRep)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        {repete === 'parcelas' && (
          <label className="campo">
            <span>Em quantas vezes?</span>
            <input
              className="entrada"
              type="number"
              inputMode="numeric"
              min={2}
              max={60}
              value={parcelas}
              onChange={(e) => {
                setParcelas(e.target.value);
                setErro('');
              }}
            />
          </label>
        )}

        {erro && <p className="erro">{erro}</p>}

        <div style={{ display: 'flex', gap: 8 }}>
          {inicial && (
            <button className="botao-apagar" style={{ padding: '0 16px' }} onClick={apagar}>
              <IconeLixo /> Apagar
            </button>
          )}
          <button className="botao-principal" style={{ flex: 1 }} onClick={salvar}>
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
