// Contas do módulo Finanças.
// Valores sempre em centavos (números inteiros), para a soma nunca errar.

import { MESES } from './datas';
import type { Financas, Lancamento } from './store';

export const CATEGORIAS = [
  { nome: 'Alimentação', cor: 'var(--menta)' },
  { nome: 'Casa', cor: 'var(--lagoa)' },
  { nome: 'Transporte', cor: '#FFD9B0' },
  { nome: 'Lazer', cor: 'var(--aqua)' },
  { nome: 'Saúde', cor: 'var(--lotus)' },
  { nome: 'Compras', cor: 'var(--lirio)' },
  { nome: 'Investimentos', cor: '#FFE3A3' },
  { nome: 'Outros', cor: 'var(--borda)' },
];

/** Nome guardado nos lançamentos marcados como transferência entre contas. */
export const TRANSFERENCIA = 'Transferência';

export const corDaCategoria = (nome: string): string =>
  nome === TRANSFERENCIA ? 'var(--aqua)' : (CATEGORIAS.find((c) => c.nome === nome)?.cor ?? 'var(--borda)');

const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 108350 -> "R$ 1.083,50" */
export function dinheiro(centavos: number): string {
  return real.format(centavos / 100).replace(/ /g, ' ');
}

/** "1.234,56", "42,9" ou "42.90" -> centavos. Devolve null se não for um valor maior que zero. */
export function paraCentavos(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const centavos = Math.round(parseFloat(t) * 100);
  return centavos > 0 ? centavos : null;
}

/** Saldo que pode ser negativo ou zero: "-1.234,56" -> -123456. Devolve null se não for um valor. */
export function paraSaldo(texto: string): number | null {
  const t = texto.trim();
  const negativo = t.startsWith('-') || t.startsWith('−');
  const corpo = (negativo ? t.slice(1) : t).trim();
  if (/^(R\$)?\s*0([.,]0{1,2})?$/.test(corpo)) return 0;
  const c = paraCentavos(corpo);
  return c === null ? null : negativo ? -c : c;
}

/** -123456 -> "-1234,56" (para preencher o campo) */
export const paraCampo = (centavos: number): string => (centavos / 100).toFixed(2).replace('.', ',');

// ---------- Meses ("2026-12") ----------

export const mesDe = (iso: string): string => iso.slice(0, 7);

export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

function distanciaMeses(de: string, ate: string): number {
  const [a1, m1] = de.split('-').map(Number);
  const [a2, m2] = ate.split('-').map(Number);
  return a2 * 12 + m2 - (a1 * 12 + m1);
}

export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} de ${a}`;
}

/** Dia do mês; se o mês é mais curto (dia 31 em fevereiro), vai para o último dia. */
export function diaNoMes(mes: string, dia: number): string {
  const [a, m] = mes.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
}

// ---------- Ocorrências: cada lançamento, em cada mês em que ele aparece ----------

export interface Ocorrencia {
  chave: string;
  mes: string;
  lanc: Lancamento; // o lançamento original
  // Valores deste mês (podem ter sido mudados só para ele)
  descricao: string;
  valor: number;
  categoria: string;
  dia: string;
  pago: boolean;
  parcela?: string; // "3/6"
}

/** Como a série se repete em `mes`: o lançamento original com as mudanças "deste mês em diante" já aplicadas. */
export function serieEm(l: Lancamento, mes: string, incluindoEsteMes = true) {
  let ef = { descricao: l.descricao, valor: l.valor, categoria: l.categoria, diaDoMes: Number(l.dia.slice(8)) };
  for (const k of Object.keys(l.aPartirDe ?? {}).sort()) {
    if (incluindoEsteMes ? k > mes : k >= mes) break;
    const a = l.aPartirDe![k];
    ef = {
      descricao: a.descricao ?? ef.descricao,
      valor: a.valor ?? ef.valor,
      categoria: a.categoria ?? ef.categoria,
      diaDoMes: a.dia ? Number(a.dia.slice(8)) : ef.diaDoMes,
    };
  }
  return ef;
}

export function ocorrenciasDoMes(lancamentos: Lancamento[], mes: string): Ocorrencia[] {
  const saida: Ocorrencia[] = [];
  for (const l of lancamentos) {
    const inicio = mesDe(l.dia);
    if (!l.repete) {
      if (inicio === mes) {
        saida.push({ chave: `${l.id}@${mes}`, mes, lanc: l, descricao: l.descricao, valor: l.valor, categoria: l.categoria, dia: l.dia, pago: l.pago });
      }
      continue;
    }
    const n = distanciaMeses(inicio, mes);
    if (n < 0) continue;
    if (l.repete.tipo === 'parcelas' && n >= l.repete.total) continue;
    if (l.fim && mes > l.fim) continue;
    const exc = l.excecoes?.[mes];
    if (exc?.removido) continue;
    const serie = serieEm(l, mes);
    saida.push({
      chave: `${l.id}@${mes}`,
      mes,
      lanc: l,
      descricao: exc?.descricao ?? serie.descricao,
      valor: exc?.valor ?? serie.valor,
      categoria: exc?.categoria ?? serie.categoria,
      dia: exc?.dia ?? diaNoMes(mes, serie.diaDoMes),
      pago: (l.pagosEm ?? []).includes(mes),
      parcela: l.repete.tipo === 'parcelas' ? `${n + 1}/${l.repete.total}` : undefined,
    });
  }
  return saida;
}

// ---------- Fatura do cartão ----------

/** Compras que entram na fatura que vence em `mesVenc`. */
export function comprasDaFatura(f: Financas, mesVenc: string): Ocorrencia[] {
  const { fechamento, vencimento } = f.cartao;
  // Se o vencimento é depois do fechamento, vence no mesmo mês em que fecha; senão, no mês seguinte.
  const mesFecha = vencimento > fechamento ? mesVenc : somarMeses(mesVenc, -1);
  const doCartao = (m: string) => ocorrenciasDoMes(f.lancamentos.filter((l) => l.cartao && l.tipo === 'saida'), m);
  const dia = (o: Ocorrencia) => Number(o.dia.slice(8));
  return [
    ...doCartao(somarMeses(mesFecha, -1)).filter((o) => dia(o) > fechamento),
    ...doCartao(mesFecha).filter((o) => dia(o) <= fechamento),
  ].sort((a, b) => b.dia.localeCompare(a.dia));
}

/** Mês de vencimento ("2026-12") da fatura em que cai uma compra feita em `diaIso`. */
export function mesDaFatura(cartao: Financas['cartao'], diaIso: string): string {
  const mesFecha = Number(diaIso.slice(8)) > cartao.fechamento ? somarMeses(mesDe(diaIso), 1) : mesDe(diaIso);
  return cartao.vencimento > cartao.fechamento ? mesFecha : somarMeses(mesFecha, 1);
}

export const somar = (lista: { valor: number }[]): number => lista.reduce((s, x) => s + x.valor, 0);

// ---------- Balanço do mês ----------

export interface LinhaMes {
  chave: string;
  titulo: string;
  dia: string;
  valor: number;
  tipo: 'entrada' | 'saida' | 'fatura';
  categoria: string;
  pago: boolean;
  parcela?: string;
  transferencia?: boolean; // entre contas da própria pessoa: aparece na lista, mas não entra nas contas
  lanc?: Lancamento; // a fatura não tem lançamento próprio
}

export interface ResumoMes {
  linhas: LinhaMes[];
  entradas: number;
  gasto: number; // já pago
  aPagar: number; // ainda vai pagar
  sobra: number; // entradas - tudo o que sai no mês
}

export function resumoDoMes(f: Financas, mes: string): ResumoMes {
  const linhas: LinhaMes[] = ocorrenciasDoMes(
    f.lancamentos.filter((l) => !l.cartao),
    mes,
  ).map((o) => ({
    chave: o.chave,
    titulo: o.descricao,
    dia: o.dia,
    valor: o.valor,
    tipo: o.lanc.tipo,
    categoria: o.categoria,
    pago: o.pago,
    parcela: o.parcela,
    transferencia: o.lanc.transferencia,
    lanc: o.lanc,
  }));

  // As compras do cartão aparecem no mês como uma linha só: a fatura, no dia do vencimento
  const totalFatura = somar(comprasDaFatura(f, mes));
  if (totalFatura > 0) {
    linhas.push({
      chave: `fatura@${mes}`,
      titulo: 'Fatura do cartão',
      dia: diaNoMes(mes, f.cartao.vencimento),
      valor: totalFatura,
      tipo: 'fatura',
      categoria: 'Cartão',
      pago: f.faturasPagas.includes(mes),
    });
  }
  linhas.sort((a, b) => b.dia.localeCompare(a.dia));

  // Transferências entre as próprias contas ficam na lista, mas não mexem no saldo
  const contam = linhas.filter((l) => !l.transferencia);
  const saidas = contam.filter((l) => l.tipo !== 'entrada');
  const entradas = somar(contam.filter((l) => l.tipo === 'entrada'));
  const gasto = somar(saidas.filter((l) => l.pago));
  const aPagar = somar(saidas.filter((l) => !l.pago));
  return { linhas, entradas, gasto, aPagar, sobra: entradas - gasto - aPagar };
}

// ---------- Saldo que passa de um mês para o outro ----------

export interface SaldoMes {
  abertura: number; // com quanto o mês começa
  manual: boolean; // true se foi corrigido à mão
  resumo: ResumoMes;
  fechamento: number; // abertura + sobra do mês: com quanto termina
}

/**
 * Saldo de cada mês até `ate`. Cada mês começa com o que o anterior terminou,
 * a não ser que você tenha corrigido a abertura daquele mês (rendimento, centavos, etc.).
 * Começa no último mês corrigido ou, se nunca corrigiu, no primeiro mês com lançamento (saldo zero).
 */
export function saldosAte(f: Financas, ate: string): Map<string, SaldoMes> {
  const corrigidos = Object.keys(f.aberturas).filter((m) => m <= ate).sort();
  let inicio = corrigidos[corrigidos.length - 1];
  if (!inicio) {
    const primeiros = f.lancamentos.map((l) => mesDe(l.dia)).sort();
    inicio = primeiros[0] && primeiros[0] < ate ? primeiros[0] : ate;
  }
  const saldos = new Map<string, SaldoMes>();
  let anterior = 0;
  for (let m = inicio; m <= ate; m = somarMeses(m, 1)) {
    const manual = m in f.aberturas;
    const abertura = manual ? f.aberturas[m] : anterior;
    const resumo = resumoDoMes(f, m);
    const fechamento = abertura + resumo.sobra;
    saldos.set(m, { abertura, manual, resumo, fechamento });
    anterior = fechamento;
  }
  return saldos;
}

/** Marca ou desmarca como pago (ou recebido) uma linha do mês. */
export function alternarPago(f: Financas, linha: LinhaMes, mes: string): Financas {
  if (linha.tipo === 'fatura') {
    const pagas = f.faturasPagas.includes(mes) ? f.faturasPagas.filter((m) => m !== mes) : [...f.faturasPagas, mes];
    return { ...f, faturasPagas: pagas };
  }
  return {
    ...f,
    lancamentos: f.lancamentos.map((l) => {
      if (l.id !== linha.lanc?.id) return l;
      if (!l.repete) return { ...l, pago: !l.pago };
      const pagos = l.pagosEm ?? [];
      return { ...l, pagosEm: pagos.includes(mes) ? pagos.filter((m) => m !== mes) : [...pagos, mes] };
    }),
  };
}

// ---------- Categorias ----------

/** Gastos do mês por categoria. Compras do cartão contam pelo dia da compra, não pelo da fatura. */
export function gastosPorCategoria(f: Financas, mes: string): { nome: string; total: number }[] {
  const porNome = new Map<string, number>();
  for (const o of ocorrenciasDoMes(f.lancamentos.filter((l) => l.tipo === 'saida' && !l.transferencia), mes)) {
    porNome.set(o.categoria, (porNome.get(o.categoria) ?? 0) + o.valor);
  }
  return [...porNome.entries()].map(([nome, total]) => ({ nome, total })).sort((a, b) => b.total - a.total);
}

/** Parcelas que caem no mês (para o resumo dos meses seguintes). */
export function parcelasDoMes(f: Financas, mes: string): number {
  return somar(
    ocorrenciasDoMes(f.lancamentos.filter((l) => l.tipo === 'saida' && !l.transferencia), mes)
      .filter((o) => o.lanc.repete?.tipo === 'parcelas'),
  );
}

// ---------- Exportar ----------

/**
 * Tudo o que está guardado em Finanças, mais o que o app calculou mês a mês,
 * para conferir os números fora do app (planilha, PDF).
 */
export function exportarFinancas(f: Financas, mesAtual: string) {
  const datas = [...f.lancamentos.map((l) => mesDe(l.dia)), ...Object.keys(f.aberturas)].sort();
  const inicio = datas[0] ?? mesAtual;
  const ultimoLancado = datas[datas.length - 1] ?? mesAtual;
  const fimPrevisto = somarMeses(mesAtual, 12);
  const fim = ultimoLancado > fimPrevisto ? ultimoLancado : fimPrevisto;
  const limite = somarMeses(inicio, 119);
  const saldos = saldosAte(f, fim > limite ? limite : fim);

  return {
    app: 'planner-diario',
    exportadoEm: new Date().toISOString(),
    observacao: 'Valores em centavos. Saídas e entradas em "lancamentos"; "calculadoNoApp" é o que a tela Mês mostra.',
    financas: f,
    calculadoNoApp: [...saldos.entries()].map(([mes, s]) => ({
      mes,
      comecouCom: s.abertura,
      ajustadoPelaUsuaria: s.manual,
      entradas: s.resumo.entradas,
      jaGasto: s.resumo.gasto,
      aPagar: s.resumo.aPagar,
      sobrouNoMes: s.resumo.sobra,
      saldoNoFim: s.fechamento,
      // "compras" são as da fatura que vence neste mês; "categorias", os gastos do mês (compras do cartão pelo dia da compra)
      linhas: s.resumo.linhas.map((l) => ({
        dia: l.dia,
        titulo: l.titulo,
        tipo: l.tipo,
        categoria: l.categoria,
        valor: l.valor,
        pago: l.pago,
        parcela: l.parcela,
        transferencia: l.transferencia || undefined,
      })),
      compras: comprasDaFatura(f, mes).map((o) => ({
        dia: o.dia,
        descricao: o.descricao,
        categoria: o.categoria,
        valor: o.valor,
        parcela: o.parcela,
      })),
      categorias: gastosPorCategoria(f, mes),
    })),
  };
}

export type Exportacao = ReturnType<typeof exportarFinancas>;
