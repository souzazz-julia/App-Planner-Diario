'use client';

import { useState } from 'react';
import { isoDia } from '@/lib/datas';
import { exportarFinancas, mesDe, type Exportacao } from '@/lib/financas';
import { usePlanner } from '@/lib/store';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** Leva os dados de Finanças para fora do app: planilha Excel ou texto copiado. */
export default function SecaoExportarFinancas() {
  const { dados } = usePlanner();
  const [aviso, setAviso] = useState('');
  const [ano, setAno] = useState<string | null>(null); // null = todos os meses
  const [escolhidos, setEscolhidos] = useState<string[]>([]); // meses marcados dentro do ano

  const exportacao = (): Exportacao => exportarFinancas(dados.financas, mesDe(isoDia(new Date())));
  const todos = exportacao().calculadoNoApp.map((m) => m.mes);
  const anos = [...new Set(todos.map((m) => m.slice(0, 4)))];

  const escolherAno = (a: string | null) => {
    setAno(a);
    setEscolhidos(a ? todos.filter((m) => m.startsWith(a)) : []);
    setAviso('');
  };
  const alternarMes = (m: string) => {
    setEscolhidos((atual) => (atual.includes(m) ? atual.filter((x) => x !== m) : [...atual, m]));
    setAviso('');
  };

  const baixar = async () => {
    if (ano && escolhidos.length === 0) return setAviso('Escolha pelo menos um mês.');
    try {
      const { gerarPlanilha } = await import('@/lib/excel');
      const nome = `planner-financas-${isoDia(new Date())}.xlsx`;
      const arquivo = new File([gerarPlanilha(exportacao(), ano ? escolhidos : undefined) as BlobPart], nome, { type: XLSX });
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
      setAviso('Não consegui gerar a planilha.');
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(exportacao(), null, 2));
      setAviso('Dados copiados.');
    } catch {
      setAviso('Não consegui copiar os dados.');
    }
  };

  return (
    <section className="card-branco">
      <h2 style={{ fontSize: 15 }}>Dados financeiros</h2>

      <div className="fichas" role="group" aria-label="Ano">
        <button className={`ficha${ano === null ? ' on' : ''}`} style={{ height: 36, ...(ano === null ? { background: 'var(--menta)' } : {}) }} aria-pressed={ano === null} onClick={() => escolherAno(null)}>
          Tudo
        </button>
        {anos.map((a) => (
          <button key={a} className={`ficha${ano === a ? ' on' : ''}`} style={{ height: 36, ...(ano === a ? { background: 'var(--menta)' } : {}) }} aria-pressed={ano === a} onClick={() => escolherAno(a)}>
            {a}
          </button>
        ))}
      </div>

      {ano && (
        <div role="group" aria-label={`Meses de ${ano}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {MESES.map((nome, i) => {
            const mes = `${ano}-${String(i + 1).padStart(2, '0')}`;
            const existe = todos.includes(mes);
            const on = escolhidos.includes(mes);
            return (
              <button
                key={mes}
                disabled={!existe}
                className={`ficha${on ? ' on' : ''}`}
                style={{ height: 40, justifyContent: 'center', opacity: existe ? 1 : 0.35, ...(on ? { background: 'var(--aqua)' } : {}) }}
                aria-pressed={on}
                onClick={() => alternarMes(mes)}
              >
                {nome}
              </button>
            );
          })}
        </div>
      )}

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
