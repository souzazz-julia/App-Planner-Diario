'use client';

import { useState } from 'react';
import { isoDia } from '@/lib/datas';
import { CATEGORIAS, TRANSFERENCIA, dinheiro, diaNoMes, mesDaFatura, mesDe, nomeDoMes, ocorrenciasDoMes, paraCentavos, serieEm, somarMeses } from '@/lib/financas';
import { type ExcecaoLancamento, type Lancamento, type TipoLancamento, novoId, usePlanner } from '@/lib/store';
import { IconeFechar, IconeLixo } from './Icones';

type Repeticao = 'nao' | 'mensal' | 'parcelas';

interface Props {
  /** Lançamento que está sendo editado; sem isso, cria um novo. */
  inicial?: Lancamento;
  /** Mês ("2026-12") em que o lançamento foi aberto; permite mudar só aquele mês de quem se repete. */
  mes?: string;
  onFechar: () => void;
  onSalvo?: () => void;
}

export default function GavetaGasto({ inicial, mes, onFechar, onSalvo }: Props) {
  const { atualizar, dados } = usePlanner();
  // Quem se repete pode ser mudado só neste mês ou neste e nos próximos
  const doMes = inicial?.repete && mes ? ocorrenciasDoMes([inicial], mes)[0] : undefined;
  const [escopo, setEscopo] = useState<'mes' | 'adiante'>('mes');
  const soEsteMes = !!doMes && escopo === 'mes';
  // Depois do primeiro mês, "e os próximos" muda só nome, valor, categoria e dia; no primeiro mês é o lançamento inteiro
  const noInicio = !!inicial && !!mes && mes === mesDe(inicial.dia);
  const daquiEmDiante = !!doMes && escopo === 'adiante' && !noInicio;
  const soCamposDoMes = soEsteMes || daquiEmDiante;
  const fonte = soEsteMes && doMes ? { valor: doMes.valor, descricao: doMes.descricao, categoria: doMes.categoria, dia: doMes.dia } : inicial;
  const [tipo, setTipo] = useState<TipoLancamento>(inicial?.tipo ?? 'saida');
  const [valor, setValor] = useState(fonte ? (fonte.valor / 100).toFixed(2).replace('.', ',') : '');
  const [descricao, setDescricao] = useState(fonte?.descricao ?? '');
  // A categoria começa vazia e precisa ser escolhida (transferência entre contas não tem categoria)
  const [categoria, setCategoria] = useState(inicial && inicial.tipo === 'saida' && !inicial.transferencia && fonte ? fonte.categoria : '');
  const [transferencia, setTransferencia] = useState(inicial?.transferencia ?? false);
  const [dia, setDia] = useState(fonte?.dia ?? isoDia(new Date()));
  const [pago, setPago] = useState(inicial?.pago ?? true);
  const [cartao, setCartao] = useState(inicial?.cartao ?? false);
  const [repete, setRepete] = useState<Repeticao>(inicial?.repete?.tipo ?? 'nao');
  const [parcelas, setParcelas] = useState(inicial?.repete?.tipo === 'parcelas' ? String(inicial.repete.total) : '2');
  // Compra parcelada nova: costuma-se saber o total; ao editar, o valor guardado é o de cada parcela
  const [valorEhTotal, setValorEhTotal] = useState(!inicial);
  const [erro, setErro] = useState('');

  const trocarEscopo = (novo: 'mes' | 'adiante') => {
    if (!inicial || !doMes || !mes) return;
    const serie = serieEm(inicial, mes);
    const de = novo === 'mes' ? doMes : { ...serie, dia: diaNoMes(mes, serie.diaDoMes) };
    setEscopo(novo);
    setValor((de.valor / 100).toFixed(2).replace('.', ','));
    setDescricao(de.descricao);
    if (inicial.tipo === 'saida' && !inicial.transferencia) setCategoria(de.categoria);
    setDia(de.dia);
    setErro('');
  };

  const saida = tipo === 'saida';
  const noCartao = saida && cartao && !transferencia;
  // Quem já se repete é marcado como pago mês a mês, na lista do mês
  const mostrarSituacao = !noCartao && !transferencia && !(inicial && inicial.repete);

  // Guarda a mudança só deste mês; se voltar a ficar igual ao resto, a exceção some
  const salvarSoEsteMes = (centavos: number) => {
    if (!inicial || !mes) return;
    if (!dia.startsWith(mes)) return setErro(`O dia tem que ser em ${nomeDoMes(mes)}`);
    const exc: ExcecaoLancamento = {};
    const nome = descricao.trim() || inicial.descricao;
    if (nome !== inicial.descricao) exc.descricao = nome;
    if (centavos !== inicial.valor) exc.valor = centavos;
    if (inicial.tipo === 'saida' && !inicial.transferencia && categoria !== inicial.categoria) exc.categoria = categoria;
    if (dia !== diaNoMes(mes, Number(inicial.dia.slice(8)))) exc.dia = dia;
    atualizar((d) => ({
      ...d,
      financas: {
        ...d.financas,
        lancamentos: d.financas.lancamentos.map((l) => {
          if (l.id !== inicial.id) return l;
          const excecoes = { ...l.excecoes };
          if (Object.keys(exc).length) excecoes[mes] = exc;
          else delete excecoes[mes];
          return { ...l, excecoes };
        }),
      },
    }));
    onSalvo?.();
    onFechar();
  };

  // Vale deste mês em diante; os meses antes ficam como estão
  const salvarDaquiEmDiante = (centavos: number) => {
    if (!inicial || !mes) return;
    if (!dia.startsWith(mes)) return setErro(`O dia tem que ser em ${nomeDoMes(mes)}`);
    const antes = serieEm(inicial, mes, false);
    const mudanca: ExcecaoLancamento = {};
    const nome = descricao.trim() || antes.descricao;
    if (nome !== antes.descricao) mudanca.descricao = nome;
    if (centavos !== antes.valor) mudanca.valor = centavos;
    if (inicial.tipo === 'saida' && !inicial.transferencia && categoria !== antes.categoria) mudanca.categoria = categoria;
    if (dia !== diaNoMes(mes, antes.diaDoMes)) mudanca.dia = dia;
    atualizar((d) => ({
      ...d,
      financas: {
        ...d.financas,
        lancamentos: d.financas.lancamentos.map((l) => {
          if (l.id !== inicial.id) return l;
          // mudanças "em diante" mais novas ficam substituídas por esta; as de um mês só continuam
          const aPartirDe = Object.fromEntries(Object.entries(l.aPartirDe ?? {}).filter(([k]) => k < mes));
          if (Object.keys(mudanca).length) aPartirDe[mes] = mudanca;
          const excecoes = { ...l.excecoes };
          delete excecoes[mes];
          return { ...l, aPartirDe, excecoes };
        }),
      },
    }));
    onSalvo?.();
    onFechar();
  };

  const salvar = () => {
    const centavos = paraCentavos(valor);
    if (centavos === null) return setErro('Escreva o valor, por exemplo 42,90');
    if (saida && !transferencia && !categoria) return setErro('Escolha uma categoria');
    if (soEsteMes) return salvarSoEsteMes(centavos);
    if (daquiEmDiante) return salvarDaquiEmDiante(centavos);
    const total = Math.floor(Number(parcelas));
    if (repete === 'parcelas' && !(total >= 2 && total <= 60)) return setErro('Parcelas: de 2 a 60');
    if (!dia) return setErro('Escolha o dia');

    // Parcelas iguais; os centavos que sobram da divisão vão para a primeira
    const dividePeloTotal = repete === 'parcelas' && valorEhTotal;
    const parcela = dividePeloTotal ? Math.floor(centavos / total) : centavos;
    if (parcela < 1) return setErro('Valor pequeno demais para tantas parcelas');
    const primeiraParcela = dividePeloTotal ? parcela + (centavos - parcela * total) : parcela;
    const estaPago = !noCartao && pago;
    const novo: Lancamento = {
      id: inicial?.id ?? novoId(),
      tipo,
      descricao: descricao.trim() || (transferencia ? TRANSFERENCIA : saida ? categoria : 'Entrada'),
      valor: parcela,
      dia,
      categoria: transferencia ? TRANSFERENCIA : saida ? categoria : 'Entrada',
      transferencia: transferencia || undefined,
      pago: estaPago,
      cartao: noCartao ? true : undefined,
      repete: repete === 'mensal' ? { tipo: 'mensal' } : repete === 'parcelas' ? { tipo: 'parcelas', total } : null,
      pagosEm: inicial?.pagosEm,
      excecoes: inicial?.excecoes,
      aPartirDe: inicial?.aPartirDe,
      fim: inicial?.fim,
    };
    // Mudar a série pelo primeiro mês vale para esse mês também: some a exceção que o escondia
    if (doMes && mes && novo.excecoes) {
      novo.excecoes = { ...novo.excecoes };
      delete novo.excecoes[mes];
    }
    if (dividePeloTotal) {
      const primeiroMes = mesDe(dia);
      const excecoes = { ...novo.excecoes };
      const exc = { ...excecoes[primeiroMes] };
      if (primeiraParcela !== parcela) exc.valor = primeiraParcela;
      else delete exc.valor;
      if (Object.keys(exc).length) excecoes[primeiroMes] = exc;
      else delete excecoes[primeiroMes];
      novo.excecoes = Object.keys(excecoes).length ? excecoes : undefined;
    }
    if (novo.repete && !inicial?.repete && estaPago) novo.pagosEm = [mesDe(dia)];
    if (!novo.repete) {
      novo.pagosEm = undefined;
      novo.excecoes = undefined;
      novo.aPartirDe = undefined;
      novo.fim = undefined;
    }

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
    if (soEsteMes && mes && doMes) {
      if (!confirm(`Apagar "${doMes.descricao}" só de ${nomeDoMes(mes)}? Nos outros meses ele continua.`)) return;
      atualizar((d) => ({
        ...d,
        financas: {
          ...d.financas,
          lancamentos: d.financas.lancamentos.map((l) =>
            l.id === inicial.id ? { ...l, excecoes: { ...l.excecoes, [mes]: { removido: true } } } : l,
          ),
        },
      }));
      onSalvo?.();
      onFechar();
      return;
    }
    if (daquiEmDiante && mes && doMes) {
      if (!confirm(`Apagar "${doMes.descricao}" de ${nomeDoMes(mes)} em diante? Os meses antes continuam.`)) return;
      atualizar((d) => ({
        ...d,
        financas: {
          ...d.financas,
          lancamentos: d.financas.lancamentos.map((l) => (l.id === inicial.id ? { ...l, fim: somarMeses(mes, -1) } : l)),
        },
      }));
      onSalvo?.();
      onFechar();
      return;
    }
    const aviso = inicial.repete ? ' Ele some de todos os meses.' : '';
    if (!confirm(`Apagar "${inicial.descricao}"?${aviso}`)) return;
    atualizar((d) => ({
      ...d,
      financas: { ...d.financas, lancamentos: d.financas.lancamentos.filter((l) => l.id !== inicial.id) },
    }));
    onFechar();
  };

  // Prévia: quanto fica cada parcela e em quais faturas elas caem
  const resumoParcelas = (() => {
    const centavos = paraCentavos(valor);
    const n = Math.floor(Number(parcelas));
    if (centavos === null || !(n >= 2 && n <= 60) || !dia) return '';
    const cada = valorEhTotal ? Math.floor(centavos / n) : centavos;
    if (cada < 1) return '';
    const sobra = valorEhTotal ? centavos - cada * n : 0;
    let texto = `${n}x de ${dinheiro(cada)}`;
    if (sobra > 0) texto += ` (a primeira fica ${dinheiro(cada + sobra)})`;
    if (noCartao) {
      const primeira = mesDaFatura(dados.financas.cartao, dia);
      texto += ` · da fatura de ${nomeDoMes(primeira)} até a de ${nomeDoMes(somarMeses(primeira, n - 1))}`;
    }
    return texto;
  })();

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

        {doMes && mes && (
          <div className="campo">
            <div className="alternador" role="group" aria-label="O que mudar">
              <button className={soEsteMes ? 'on' : ''} style={soEsteMes ? { background: 'var(--lirio)' } : undefined} aria-pressed={soEsteMes} onClick={() => trocarEscopo('mes')}>
                Só este mês
              </button>
              <button className={!soEsteMes ? 'on' : ''} style={!soEsteMes ? { background: 'var(--lirio)' } : undefined} aria-pressed={!soEsteMes} onClick={() => trocarEscopo('adiante')}>
                Este e os próximos
              </button>
            </div>
            {soEsteMes && <span className="texto-suave">Só muda em {nomeDoMes(mes)}. Os outros meses ficam como estão.</span>}
            {daquiEmDiante && <span className="texto-suave">Muda de {nomeDoMes(mes)} em diante. Os meses antes ficam como estão.</span>}
          </div>
        )}

        {!soCamposDoMes && (
        <div className="alternador" role="group" aria-label="Tipo">
          <button className={saida ? 'on' : ''} style={saida ? { background: 'var(--lotus)' } : undefined} aria-pressed={saida} onClick={() => setTipo('saida')}>
            Saída
          </button>
          <button className={!saida ? 'on' : ''} style={!saida ? { background: 'var(--menta)' } : undefined} aria-pressed={!saida} onClick={() => setTipo('entrada')}>
            Entrada
          </button>
        </div>
        )}

        <label className="campo">
          <span>{repete === 'parcelas' ? (valorEhTotal ? 'Valor total da compra' : 'Valor de cada parcela') : 'Valor'}</span>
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

        {!soCamposDoMes && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span className="rotulo">
              Transferência entre minhas contas
              <span className="texto-suave" style={{ display: 'block', fontWeight: 600 }}>Não mexe no saldo nem conta como gasto</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={transferencia}
              aria-label="Transferência entre minhas contas"
              className={`interruptor${transferencia ? ' on' : ''}`}
              onClick={() => {
                setTransferencia(!transferencia);
                setErro('');
              }}
            >
              <span />
            </button>
          </div>
        )}

        {saida && !transferencia && (
          <div className="campo">
            <span className="rotulo">Categoria</span>
            <div className="fichas" role="group" aria-label="Categoria">
              {CATEGORIAS.map((c) => (
                <button
                  key={c.nome}
                  className={`ficha${categoria === c.nome ? ' on' : ''}`}
                  style={categoria === c.nome ? { background: c.cor } : undefined}
                  aria-pressed={categoria === c.nome}
                  onClick={() => {
                    setCategoria(c.nome);
                    setErro('');
                  }}
                >
                  {c.nome}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="campo">
          <span>{noCartao ? 'Dia da compra' : saida ? 'Dia (ou vencimento)' : 'Dia'}</span>
          <input
            type="date"
            className="entrada"
            value={dia}
            min={soCamposDoMes && mes ? diaNoMes(mes, 1) : undefined}
            max={soCamposDoMes && mes ? diaNoMes(mes, 31) : undefined}
            onChange={(e) => setDia(e.target.value)}
          />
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

        {saida && !transferencia && !soCamposDoMes && (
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

        {!soCamposDoMes && (
        <div className="campo">
          <span className="rotulo">{noCartao ? 'Como foi no cartão?' : 'Repete?'}</span>
          <div className="fichas" role="group" aria-label="Repetição">
            {(
              [
                ['nao', noCartao ? 'À vista' : 'Não repete'],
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
        )}

        {!soCamposDoMes && repete === 'parcelas' && (
          <div className="campo">
            <span className="rotulo">O valor que você digitou é</span>
            <div className="alternador" role="group" aria-label="O valor é do total ou de cada parcela">
              <button className={valorEhTotal ? 'on' : ''} style={valorEhTotal ? { background: 'var(--aqua)' } : undefined} aria-pressed={valorEhTotal} onClick={() => setValorEhTotal(true)}>
                Do total
              </button>
              <button className={!valorEhTotal ? 'on' : ''} style={!valorEhTotal ? { background: 'var(--aqua)' } : undefined} aria-pressed={!valorEhTotal} onClick={() => setValorEhTotal(false)}>
                De cada parcela
              </button>
            </div>
          </div>
        )}

        {!soCamposDoMes && repete === 'parcelas' && (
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

        {!soCamposDoMes && repete === 'parcelas' && resumoParcelas && <p className="texto-suave">{resumoParcelas}</p>}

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
