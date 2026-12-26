'use client';

import { useState } from 'react';
import { isoDia } from '@/lib/datas';
import { exportarFinancas, mesDe, type Exportacao } from '@/lib/financas';
import { usePlanner } from '@/lib/store';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const rotuloMes = (m: string) => `${MESES_CURTOS[Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`;

/** Leva os dados de Finanças para fora do app: planilha Excel ou texto copiado. */
export default function SecaoExportarFinancas() {
  const { dados } = usePlanner();
  const [aviso, setAviso] = useState('');
  const [escolha, setEscolha] = useState<string[] | null>(null); // null = todos os meses

  const exportacao = (): Exportacao => exportarFinancas(dados.financas, mesDe(isoDia(new Date())));
  const todos = exportacao().calculadoNoApp.map((m) => m.mes);
  const anos = [...new Set(todos.map((m) => m.slice(0, 4)))];
  const marcados = escolha ?? todos;

  const alternarMes = (m: string) => {
    const atual = escolha ?? todos;
    const novo = atual.includes(m) ? atual.filter((x) => x !== m) : [...atual, m];
    setEscolha(novo.length === todos.length ? null : novo);
    setAviso('');
  };

  const baixar = async () => {
    if (marcados.length === 0) return setAviso('Escolha pelo menos um mês.');
    try {
      const { gerarPlanilha } = await import('@/lib/excel');
      const nome = `planner-financas-${isoDia(new Date())}.xlsx`;
      const arquivo = new File([gerarPlanilha(exportacao(), escolha ?? undefined) as BlobPart], nome, { type: XLSX });
      // No celular, a folha de compartilhar deixa salvar em Arquivos ou mandar por onde quiser
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: nome });
        return setAviso('Planilha pronta.');
      }
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement('a');
      link.href = url;
      link.download = nome;
      link.click();
      URL.revokeObjectURL(url);
      setAviso('Planilha baixada.');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // fechou a folha de compartilhar
      setAviso('Não consegui gerar a planilha. Tente copiar os dados.');
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(exportacao(), null, 2));
      setAviso('Dados copiados. Agora é só colar na conversa.');
    } catch {
      setAviso('Não consegui copiar os dados.');
    }
  };

  return (
    <section className="card-branco">
      <h2 style={{ fontSize: 15 }}>Dados financeiros</h2>
      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
        Planilha Excel com resumo, lançamentos, cartão e gastos por categoria. Escolha o período:
      </p>
      <div className="fichas" role="group" aria-label="Atalhos de período">
        <button className={`ficha${escolha === null ? ' on' : ''}`} style={{ height: 36, ...(escolha === null ? { background: 'var(--menta)' } : {}) }} onClick={() => setEscolha(null)}>
          Tudo
        </button>
        {anos.map((a) => (
          <button key={a} className="ficha" style={{ height: 36 }} onClick={() => setEscolha(todos.filter((m) => m.startsWith(a)))}>
            Ano {a}
          </button>
        ))}
      </div>
      <div className="fichas" role="group" aria-label="Meses">
        {todos.map((m) => {
          const on = marcados.includes(m);
          return (
            <button key={m} className={`ficha${on ? ' on' : ''}`} style={{ height: 36, ...(on ? { background: 'var(--aqua)' } : {}) }} aria-pressed={on} onClick={() => alternarMes(m)}>
              {rotuloMes(m)}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="acao" style={{ background: 'var(--menta)', height: 44 }} onClick={baixar}>
          Baixar Excel
        </button>
        <button className="acao" style={{ background: 'var(--aqua)', height: 44 }} onClick={copiar}>
          Copiar dados
        </button>
      </div>
      {aviso && (
        <p className="texto-suave" role="status" style={{ margin: 0 }}>
          {aviso}
        </p>
      )}
    </section>
  );
}
