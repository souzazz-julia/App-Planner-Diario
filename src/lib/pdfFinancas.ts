// PDF de Finanças: um mês por seção, no estilo de extrato.
// Só roda no navegador (ou no node, para testar); a biblioteca de PDF é carregada na hora de gerar.

import {
  comprasDaFatura,
  dinheiro,
  nomeDoMes,
  resumoDoMes,
  saldosAte,
  somar,
  type LinhaMes,
  type SaldoMes,
} from './financas';
import type { Financas } from './store';

type Cor = [number, number, number];

const TINTA: Cor = [34, 48, 74];
const SUAVE: Cor = [91, 100, 120];
const BORDA: Cor = [230, 224, 240];
const CINZA: Cor = [243, 240, 248];
const MENTA: Cor = [226, 244, 230];
const VERDE: Cor = [46, 107, 64];
const ROSA: Cor = [168, 51, 107];
const LIRIO: Cor = [203, 183, 245];

const MARGEM = 12;
const LARGURA = 210;
const ALTURA = 297;
const UTIL = LARGURA - MARGEM * 2;

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const nomeMes = (mes: string) => maiuscula(nomeDoMes(mes));
const curta = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;
const completa = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
/** Valores com sinal em texto simples: a fonte padrão do PDF não tem o sinal de menos do Unicode. */
const comSinal = (centavos: number) => (centavos < 0 ? '- ' : '') + dinheiro(Math.abs(centavos));

function situacao(l: LinhaMes): string {
  if (l.transferencia) return 'Transferência';
  if (l.tipo === 'entrada') return l.pago ? 'Recebido' : 'A receber';
  if (l.tipo === 'fatura') return l.pago ? 'Paga' : 'A pagar';
  return l.pago ? 'Pago' : 'A pagar';
}

/** Dentro do dia, o que entra vem antes do que sai. */
function ordemExtrato(a: LinhaMes, b: LinhaMes): number {
  if (a.dia !== b.dia) return a.dia.localeCompare(b.dia);
  const peso = (l: LinhaMes) => (l.tipo === 'entrada' ? 0 : 1);
  return peso(a) - peso(b) || a.titulo.localeCompare(b.titulo, 'pt-BR');
}

function saldoDoMes(f: Financas, saldos: Map<string, SaldoMes>, mes: string): SaldoMes {
  const achado = saldos.get(mes);
  if (achado) return achado;
  // Mês antes do primeiro lançamento: começa do zero
  const resumo = resumoDoMes(f, mes);
  return { abertura: 0, manual: false, resumo, fechamento: resumo.sobra };
}

/**
 * Gera o PDF dos meses escolhidos ("2026-12", ...). Com mais de um mês, a primeira página é um resumo.
 */
export async function gerarPdfFinancas(f: Financas, meses: string[], nome: string): Promise<Blob> {
  const ordenados = [...meses].sort();
  if (ordenados.length === 0) throw new Error('Escolha pelo menos um mês.');

  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const saldos = saldosAte(f, ordenados[ordenados.length - 1]);
  const geradoEm = completa(new Date().toISOString().slice(0, 10));
  let primeiraPaginaDaSecao = 1;

  const posicaoFinal = () => (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 0;

  // Faixa de cima de cada seção
  const cabecalho = (titulo: string, detalhe: string) => {
    doc.setFillColor(...TINTA);
    doc.rect(0, 0, LARGURA, 26, 'F');
    doc.setFillColor(...LIRIO);
    doc.rect(0, 26, LARGURA, 1.6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Extrato financeiro', MARGEM, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Planner Diário${nome ? ` · ${nome}` : ''}`, MARGEM, 18.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(titulo, LARGURA - MARGEM, 12, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(detalhe, LARGURA - MARGEM, 18.5, { align: 'right' });
    doc.setTextColor(...TINTA);
  };

  // Quando a seção passa de uma página, as seguintes ganham uma linha de continuação
  const continuacao = (titulo: string) => () => {
    const pagina = doc.getCurrentPageInfo().pageNumber;
    if (pagina === primeiraPaginaDaSecao) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SUAVE);
    doc.text(`${titulo} · continuação`, MARGEM, 10);
    doc.setTextColor(...TINTA);
  };

  const caixa = (x: number, y: number, w: number, rotulo: string, valor: string, cor: Cor, fundo: Cor) => {
    doc.setFillColor(...fundo);
    doc.setDrawColor(...BORDA);
    doc.roundedRect(x, y, w, 17, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SUAVE);
    doc.text(rotulo, x + 3, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...cor);
    doc.text(valor, x + 3, y + 13);
    doc.setTextColor(...TINTA);
  };

  // ---------- Resumo do período ----------
  if (ordenados.length > 1) {
    const primeiro = ordenados[0];
    const ultimo = ordenados[ordenados.length - 1];
    cabecalho('Resumo do período', `${nomeMes(primeiro)} a ${nomeMes(ultimo)}`);
    const dados = ordenados.map((m) => saldoDoMes(f, saldos, m));
    const linhas = ordenados.map((m, i) => {
      const s = dados[i];
      return [
        nomeMes(m),
        comSinal(s.abertura),
        dinheiro(s.resumo.entradas),
        dinheiro(s.resumo.gasto + s.resumo.aPagar),
        comSinal(s.resumo.sobra),
        comSinal(s.fechamento),
      ];
    });
    const entradas = somar(dados.map((s) => ({ valor: s.resumo.entradas })));
    const saidas = somar(dados.map((s) => ({ valor: s.resumo.gasto + s.resumo.aPagar })));
    linhas.push([
      'Total do período',
      comSinal(dados[0].abertura),
      dinheiro(entradas),
      dinheiro(saidas),
      comSinal(entradas - saidas),
      comSinal(dados[dados.length - 1].fechamento),
    ]);
    autoTable(doc, {
      startY: 36,
      margin: { left: MARGEM, right: MARGEM, top: 16, bottom: 16 },
      head: [['Mês', 'Saldo inicial', 'Entradas', 'Saídas', 'Resultado', 'Saldo final']],
      body: linhas,
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, textColor: TINTA, lineColor: BORDA, lineWidth: 0.2, cellPadding: 2.6 },
      headStyles: { fillColor: TINTA, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [252, 250, 255] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right', textColor: VERDE },
        3: { halign: 'right', textColor: ROSA },
        4: { halign: 'right' },
        5: { halign: 'right', fontStyle: 'bold' },
      },
      didParseCell: (d) => {
        if (d.section === 'head' && d.column.index >= 1) d.cell.styles.halign = 'right';
        if (d.section === 'body' && d.row.index === linhas.length - 1) {
          d.cell.styles.fontStyle = 'bold';
          d.cell.styles.fillColor = MENTA;
        }
      },
      didDrawPage: continuacao('Resumo do período'),
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SUAVE);
    const nota = doc.splitTextToSize(
      'Saídas incluem a fatura do cartão no mês em que ela vence. Os valores incluem também o que ainda está por pagar ou receber. Transferências entre contas próprias não entram nos totais.',
      UTIL,
    );
    doc.text(nota, MARGEM, posicaoFinal() + 6);
    doc.setTextColor(...TINTA);
  }

  // ---------- Um mês por seção ----------
  ordenados.forEach((mes, indice) => {
    if (indice > 0 || ordenados.length > 1) doc.addPage();
    primeiraPaginaDaSecao = doc.getCurrentPageInfo().pageNumber;

    const s = saldoDoMes(f, saldos, mes);
    const { resumo } = s;
    const titulo = nomeMes(mes);
    cabecalho(titulo, `Gerado em ${geradoEm}`);

    // Quatro números do mês
    const largura = (UTIL - 3 * 4) / 4;
    const y = 33;
    caixa(MARGEM, y, largura, s.manual ? 'SALDO INICIAL (AJUSTADO)' : 'SALDO INICIAL', comSinal(s.abertura), TINTA, [255, 255, 255]);
    caixa(MARGEM + (largura + 4), y, largura, 'ENTRADAS', dinheiro(resumo.entradas), VERDE, [255, 255, 255]);
    caixa(MARGEM + (largura + 4) * 2, y, largura, 'SAÍDAS', dinheiro(resumo.gasto + resumo.aPagar), ROSA, [255, 255, 255]);
    caixa(MARGEM + (largura + 4) * 3, y, largura, 'SALDO FINAL', comSinal(s.fechamento), TINTA, MENTA);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SUAVE);
    const resultado =
      resumo.sobra < 0 ? `Faltou no mês: ${dinheiro(Math.abs(resumo.sobra))}` : `Sobrou no mês: ${dinheiro(resumo.sobra)}`;
    doc.text(`${resultado} (entradas menos saídas)`, MARGEM, y + 23);
    doc.setTextColor(...TINTA);

    // Movimentações com o saldo depois de cada uma
    const ordenadas = [...resumo.linhas].sort(ordemExtrato);
    let corrente = s.abertura;
    const corpo: string[][] = [['', 'Saldo inicial', '', '', '', comSinal(s.abertura)]];
    for (const l of ordenadas) {
      let saldo = '';
      let valor = dinheiro(l.valor);
      if (!l.transferencia) {
        corrente += l.tipo === 'entrada' ? l.valor : -l.valor;
        saldo = comSinal(corrente);
        valor = `${l.tipo === 'entrada' ? '+ ' : '- '}${valor}`;
      }
      const nomeLinha = l.tipo === 'fatura' ? `${l.titulo} (vence ${curta(l.dia)})` : l.parcela ? `${l.titulo} (parcela ${l.parcela})` : l.titulo;
      corpo.push([curta(l.dia), nomeLinha, l.categoria, situacao(l), valor, saldo]);
    }
    corpo.push(['', 'Saldo final', '', '', '', comSinal(s.fechamento)]);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Movimentações', MARGEM, y + 31);
    autoTable(doc, {
      startY: y + 34,
      margin: { left: MARGEM, right: MARGEM, top: 16, bottom: 16 },
      head: [['Data', 'Descrição', 'Categoria', 'Situação', 'Valor', 'Saldo']],
      body: corpo,
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.2, textColor: TINTA, cellPadding: { top: 2, bottom: 2, left: 1.6, right: 1.6 }, lineColor: BORDA, lineWidth: { bottom: 0.15 } },
      headStyles: { fillColor: TINTA, textColor: [255, 255, 255], fontStyle: 'bold', lineWidth: 0 },
      columnStyles: {
        0: { cellWidth: 14 },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 27 },
        3: { cellWidth: 23 },
        4: { cellWidth: 27, halign: 'right' },
        5: { cellWidth: 27, halign: 'right' },
      },
      didParseCell: (d) => {
        if (d.section === 'head' && d.column.index >= 4) d.cell.styles.halign = 'right';
        if (d.section !== 'body') return;
        const ultima = corpo.length - 1;
        if (d.row.index === 0 || d.row.index === ultima) {
          d.cell.styles.fontStyle = 'bold';
          d.cell.styles.fillColor = d.row.index === 0 ? CINZA : MENTA;
          return;
        }
        const l = ordenadas[d.row.index - 1];
        if (l.transferencia) d.cell.styles.textColor = SUAVE;
        else if (d.column.index === 4) d.cell.styles.textColor = l.tipo === 'entrada' ? VERDE : ROSA;
        if (d.column.index === 5) {
          d.cell.styles.fontStyle = 'bold';
          if (String(d.cell.raw).startsWith('-')) d.cell.styles.textColor = ROSA;
        }
        if (d.column.index === 3 && !l.pago && !l.transferencia) d.cell.styles.fontStyle = 'italic';
      },
      didDrawPage: continuacao(titulo),
    });

    // Notas do mês
    const notas: string[] = [];
    if (ordenadas.some((l) => !l.pago && !l.transferencia)) {
      notas.push('O saldo depois de cada linha e o saldo final incluem também o que ainda está por pagar ou receber.');
    }
    if (ordenadas.some((l) => l.transferencia)) {
      notas.push('Transferências entre contas próprias aparecem na lista, mas não entram nos totais nem no saldo.');
    }
    if (notas.length) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...SUAVE);
      doc.text(doc.splitTextToSize(notas.join(' '), UTIL), MARGEM, posicaoFinal() + 5);
      doc.setTextColor(...TINTA);
    }

    // Detalhe da fatura do cartão que vence neste mês
    const compras = comprasDaFatura(f, mes).sort((a, b) => a.dia.localeCompare(b.dia) || a.descricao.localeCompare(b.descricao, 'pt-BR'));
    if (compras.length > 0) {
      const venc = resumo.linhas.find((l) => l.tipo === 'fatura');
      let yDetalhe = posicaoFinal() + (notas.length ? 8 + notas.join(' ').length / 130 * 3.4 : 8);
      if (yDetalhe > ALTURA - 50) {
        doc.addPage();
        yDetalhe = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...TINTA);
      doc.text(`Compras da fatura do cartão${venc ? ` que vence em ${curta(venc.dia)}` : ''}`, MARGEM, yDetalhe);
      const corpoFatura = compras.map((o) => [curta(o.dia), o.descricao, o.categoria, o.parcela ?? '', dinheiro(o.valor)]);
      corpoFatura.push(['', 'Total da fatura', '', '', dinheiro(somar(compras))]);
      autoTable(doc, {
        startY: yDetalhe + 3,
        margin: { left: MARGEM, right: MARGEM, top: 16, bottom: 16 },
        head: [['Data', 'Descrição', 'Categoria', 'Parcela', 'Valor']],
        body: corpoFatura,
        theme: 'plain',
        styles: { font: 'helvetica', fontSize: 8.2, textColor: TINTA, cellPadding: { top: 1.8, bottom: 1.8, left: 1.6, right: 1.6 }, lineColor: BORDA, lineWidth: { bottom: 0.15 } },
        headStyles: { fillColor: SUAVE, textColor: [255, 255, 255], fontStyle: 'bold', lineWidth: 0 },
        columnStyles: {
          0: { cellWidth: 14 },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 30 },
          3: { cellWidth: 20 },
          4: { cellWidth: 28, halign: 'right' },
        },
        didParseCell: (d) => {
          if (d.section === 'head' && d.column.index === 4) d.cell.styles.halign = 'right';
          if (d.section === 'body' && d.row.index === corpoFatura.length - 1) {
            d.cell.styles.fontStyle = 'bold';
            d.cell.styles.fillColor = CINZA;
          }
        },
        didDrawPage: continuacao(`${titulo} · fatura`),
      });
    }
  });

  // Rodapé em todas as páginas
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDA);
    doc.setLineWidth(0.2);
    doc.line(MARGEM, ALTURA - 12, LARGURA - MARGEM, ALTURA - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SUAVE);
    doc.text('Planner Diário · controle pessoal, não substitui o extrato do banco', MARGEM, ALTURA - 7.5);
    doc.text(`Página ${p} de ${total}`, LARGURA - MARGEM, ALTURA - 7.5, { align: 'right' });
  }

  return doc.output('blob');
}
