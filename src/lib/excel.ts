// Monta uma planilha .xlsx (sem biblioteca de planilha: só XML dentro de um zip).

import { strToU8, zipSync } from 'fflate';
import { nomeDoMes, type Exportacao } from './financas';

type Celula = string | number | Date | null;
type Estilo = 'texto' | 'cabecalho' | 'dinheiro' | 'data' | 'total' | 'totalDinheiro';
const ESTILOS: Record<Estilo, number> = { texto: 0, cabecalho: 1, dinheiro: 2, data: 3, total: 4, totalDinheiro: 6 };

interface Aba {
  nome: string;
  colunas: { titulo: string; largura: number; tipo: 'texto' | 'dinheiro' | 'data' }[];
  linhas: Celula[][];
  totais?: number[]; // índices das colunas de dinheiro que ganham uma linha de total
}

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const letra = (i: number) => String.fromCharCode(65 + i);

/** Dia (Date em UTC) -> número de série do Excel */
const serie = (d: Date) => Math.round(d.getTime() / 86400000) + 25569;

function celula(valor: Celula, estilo: Estilo, ref: string): string {
  const s = ESTILOS[estilo];
  if (valor === null || valor === '') return `<c r="${ref}" s="${s}"/>`;
  if (typeof valor === 'number') return `<c r="${ref}" s="${s}"><v>${valor}</v></c>`;
  if (valor instanceof Date) return `<c r="${ref}" s="${s}"><v>${serie(valor)}</v></c>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
}

function xmlDaAba(aba: Aba): string {
  const linhasXml: string[] = [];
  const cab = aba.colunas.map((c, i) => celula(c.titulo, 'cabecalho', `${letra(i)}1`)).join('');
  linhasXml.push(`<row r="1" ht="22" customHeight="1">${cab}</row>`);
  aba.linhas.forEach((linha, r) => {
    const n = r + 2;
    const cels = aba.colunas
      .map((c, i) => {
        return celula(linha[i] ?? null, c.tipo, `${letra(i)}${n}`);
      })
      .join('');
    linhasXml.push(`<row r="${n}">${cels}</row>`);
  });
  const ultima = aba.linhas.length + 1;
  if (aba.totais?.length && aba.linhas.length) {
    const n = ultima + 1;
    const cels = aba.colunas
      .map((_, i) => {
        if (i === 0) return celula('Total', 'total', `A${n}`);
        if (!aba.totais!.includes(i)) return celula(null, 'total', `${letra(i)}${n}`);
        return `<c r="${letra(i)}${n}" s="${ESTILOS.totalDinheiro}"><f>SUBTOTAL(109,${letra(i)}2:${letra(i)}${ultima})</f></c>`;
      })
      .join('');
    linhasXml.push(`<row r="${n}">${cels}</row>`);
  }
  const largs = aba.colunas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.largura}" customWidth="1"/>`).join('');
  const filtro = aba.linhas.length ? `<autoFilter ref="A1:${letra(aba.colunas.length - 1)}${aba.linhas.length + 1}"/>` : '';
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${largs}</cols><sheetData>${linhasXml.join('')}</sheetData>${filtro}</worksheet>`
  );
}

const ESTILOS_XML =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;[Red]\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>` +
  `<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
  `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FF22304A"/><bgColor indexed="64"/></patternFill></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FFF3F0F8"/><bgColor indexed="64"/></patternFill></fill></fills>` +
  `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF22304A"/></top><bottom/><diagonal/></border></borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="7">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` + // 0 texto
  `<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>` + // 1 cabeçalho
  `<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` + // 2 dinheiro
  `<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf>` + // 3 data
  `<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>` + // 4 total (texto)
  `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>` + // 5 negrito (livre)
  `<xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>` + // 6 total (dinheiro)
  `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function empacotar(abas: Aba[]): Uint8Array {
  const arquivos: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
        `</Types>`,
    ),
    '_rels/.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    'xl/workbook.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>` +
        abas.map((a, i) => `<sheet name="${escapar(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
        `</sheets></workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
        `<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ),
    'xl/styles.xml': strToU8(ESTILOS_XML),
  };
  abas.forEach((a, i) => (arquivos[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(xmlDaAba(a))));
  return zipSync(arquivos);
}

// ---------- Conteúdo ----------

const reais = (centavos: number) => centavos / 100;
const dia = (iso: string) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))));

function situacao(tipo: string, pago: boolean, transferencia: boolean): string {
  if (transferencia) return '—';
  if (tipo === 'entrada') return pago ? 'Recebido' : 'Vai receber';
  return pago ? 'Pago' : 'Vai pagar';
}

const TIPOS: Record<string, string> = { entrada: 'Entrada', saida: 'Saída', fatura: 'Fatura do cartão' };

/** Planilha com os meses escolhidos (ou todos): resumo, lançamentos, fatura do cartão e gastos por categoria. */
export function gerarPlanilha(exp: Exportacao, meses?: string[]): Uint8Array {
  const escolhidos = exp.calculadoNoApp.filter((m) => !meses || meses.includes(m.mes));
  const nome = (m: string) => {
    const t = nomeDoMes(m);
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  const resumo: Aba = {
    nome: 'Resumo',
    colunas: [
      { titulo: 'Mês', largura: 20, tipo: 'texto' },
      { titulo: 'Começou com', largura: 16, tipo: 'dinheiro' },
      { titulo: 'Entradas', largura: 16, tipo: 'dinheiro' },
      { titulo: 'Já gasto', largura: 16, tipo: 'dinheiro' },
      { titulo: 'Vai gastar', largura: 16, tipo: 'dinheiro' },
      { titulo: 'Sobrou (faltou) no mês', largura: 22, tipo: 'dinheiro' },
      { titulo: 'Saldo no fim do mês', largura: 20, tipo: 'dinheiro' },
      { titulo: 'Saldo ajustado por você?', largura: 24, tipo: 'texto' },
    ],
    linhas: escolhidos.map((m) => [
      nome(m.mes),
      reais(m.comecouCom),
      reais(m.entradas),
      reais(m.jaGasto),
      reais(m.aPagar),
      reais(m.sobrouNoMes),
      reais(m.saldoNoFim),
      m.ajustadoPelaUsuaria ? 'Sim' : 'Não',
    ]),
    totais: [2, 3, 4, 5],
  };

  const lancamentos: Aba = {
    nome: 'Lançamentos',
    colunas: [
      { titulo: 'Mês', largura: 20, tipo: 'texto' },
      { titulo: 'Dia', largura: 12, tipo: 'data' },
      { titulo: 'Descrição', largura: 46, tipo: 'texto' },
      { titulo: 'Tipo', largura: 16, tipo: 'texto' },
      { titulo: 'Categoria', largura: 16, tipo: 'texto' },
      { titulo: 'Parcela', largura: 9, tipo: 'texto' },
      { titulo: 'Situação', largura: 13, tipo: 'texto' },
      { titulo: 'Valor', largura: 16, tipo: 'dinheiro' },
      { titulo: 'Efeito no saldo', largura: 16, tipo: 'dinheiro' },
    ],
    linhas: escolhidos.flatMap((m) =>
      [...m.linhas]
        .sort((a, b) => a.dia.localeCompare(b.dia))
        .map((l): Celula[] => {
          const transf = !!l.transferencia;
          const efeito = transf ? 0 : l.tipo === 'entrada' ? l.valor : -l.valor;
          return [
            nome(m.mes),
            dia(l.dia),
            l.titulo,
            transf ? 'Transferência' : TIPOS[l.tipo] ?? l.tipo,
            l.categoria,
            l.parcela ?? '',
            situacao(l.tipo, l.pago, transf),
            reais(l.valor),
            reais(efeito),
          ];
        }),
    ),
    totais: [8],
  };

  const comCompras = escolhidos.filter((m) => m.compras.length > 0);
  const cartao: Aba = {
    nome: 'Cartão',
    colunas: [
      { titulo: 'Fatura (vence em)', largura: 20, tipo: 'texto' },
      { titulo: 'Dia da compra', largura: 14, tipo: 'data' },
      { titulo: 'Descrição', largura: 46, tipo: 'texto' },
      { titulo: 'Categoria', largura: 16, tipo: 'texto' },
      { titulo: 'Parcela', largura: 9, tipo: 'texto' },
      { titulo: 'Valor', largura: 16, tipo: 'dinheiro' },
    ],
    linhas: comCompras.flatMap((m) =>
      [...m.compras]
        .sort((a, b) => a.dia.localeCompare(b.dia))
        .map((c): Celula[] => [nome(m.mes), dia(c.dia), c.descricao, c.categoria, c.parcela ?? '', reais(c.valor)]),
    ),
    totais: [5],
  };

  // Gastos por categoria: uma linha por mês, uma coluna por categoria
  const nomesCategorias = [...new Set(escolhidos.flatMap((m) => m.categorias.map((c) => c.nome)))].sort();
  const categorias: Aba = {
    nome: 'Por categoria',
    colunas: [
      { titulo: 'Mês', largura: 20, tipo: 'texto' },
      ...nomesCategorias.map((n) => ({ titulo: n, largura: 15, tipo: 'dinheiro' as const })),
      { titulo: 'Total', largura: 16, tipo: 'dinheiro' as const },
    ],
    linhas: escolhidos.map((m): Celula[] => {
      const porNome = new Map(m.categorias.map((c) => [c.nome, c.total]));
      const total = m.categorias.reduce((s, c) => s + c.total, 0);
      return [nome(m.mes), ...nomesCategorias.map((n) => reais(porNome.get(n) ?? 0)), reais(total)];
    }),
    totais: nomesCategorias.map((_, i) => i + 1).concat(nomesCategorias.length + 1),
  };

  return empacotar([resumo, lancamentos, cartao, categorias]);
}
