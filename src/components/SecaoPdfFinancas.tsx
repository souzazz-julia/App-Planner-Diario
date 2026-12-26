'use client';

import { useState } from 'react';
import { MESES, isoDia } from '@/lib/datas';
import { mesDe } from '@/lib/financas';
import { usePlanner } from '@/lib/store';

const curto = (i: number) => MESES[i].charAt(0).toUpperCase() + MESES[i].slice(1, 3);

/** Escolhe o ano todo ou alguns meses e gera o PDF no estilo extrato. */
export default function SecaoPdfFinancas() {
  const { dados } = usePlanner();
  const f = dados.financas;
  const hoje = mesDe(isoDia(new Date()));
  const anoAtual = Number(hoje.slice(0, 4));

  // O primeiro mês com algum dado; antes dele não há o que mostrar
  const datas = [...f.lancamentos.map((l) => mesDe(l.dia)), ...Object.keys(f.aberturas)].sort();
  const primeiro = datas[0];
  const anoInicial = primeiro ? Math.min(Number(primeiro.slice(0, 4)), anoAtual) : anoAtual;
  const anos = Array.from({ length: anoAtual + 1 - anoInicial + 1 }, (_, i) => anoInicial + i);

  const [ano, setAno] = useState(anoAtual);
  const [escolhidos, setEscolhidos] = useState<string[]>(primeiro && hoje >= primeiro ? [hoje] : []);
  const [gerando, setGerando] = useState(false);
  const [aviso, setAviso] = useState('');

  const mesesDoAno = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`);
  const disponiveis = primeiro ? mesesDoAno.filter((m) => m >= primeiro) : [];
  const anoTodoMarcado = disponiveis.length > 0 && disponiveis.every((m) => escolhidos.includes(m));

  const alternar = (mes: string) => {
    setAviso('');
    setEscolhidos((atual) => (atual.includes(mes) ? atual.filter((m) => m !== mes) : [...atual, mes]));
  };
  const alternarAnoTodo = () => {
    setAviso('');
    setEscolhidos((atual) =>
      anoTodoMarcado
        ? atual.filter((m) => !disponiveis.includes(m))
        : [...atual.filter((m) => !disponiveis.includes(m)), ...disponiveis],
    );
  };

  const gerar = async () => {
    if (escolhidos.length === 0 || gerando) return;
    setGerando(true);
    setAviso('');
    try {
      const { gerarPdfFinancas } = await import('@/lib/pdfFinancas');
      const ordenados = [...escolhidos].sort();
      const blob = await gerarPdfFinancas(f, ordenados, dados.ajustes.nome);
      const nome =
        ordenados.length === 1
          ? `extrato-${ordenados[0]}.pdf`
          : `extrato-${ordenados[0]}-a-${ordenados[ordenados.length - 1]}.pdf`;
      const arquivo = new File([blob], nome, { type: 'application/pdf' });
      // No celular, a folha de compartilhar deixa salvar em Arquivos ou mandar por onde quiser
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: nome });
        setAviso('PDF pronto.');
      } else {
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement('a');
        link.href = url;
        link.download = nome;
        link.click();
        URL.revokeObjectURL(url);
        setAviso('PDF baixado.');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setAviso('Não consegui gerar o PDF. Tente de novo.');
    } finally {
      setGerando(false);
    }
  };

  return (
    <section className="card-branco">
      <h2 style={{ fontSize: 15 }}>PDF dos meses</h2>
      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
        Um extrato por mês, com entradas, saídas e saldo no fim. Escolha o ano todo ou só alguns meses.
      </p>

      {!primeiro ? (
        <p className="vazio">Anote algum lançamento em Finanças para gerar o PDF.</p>
      ) : (
        <>
          <div className="fichas" role="group" aria-label="Ano">
            {anos.map((a) => (
              <button
                key={a}
                className={`ficha${ano === a ? ' on' : ''}`}
                style={{ height: 36, ...(ano === a ? { background: 'var(--lirio)' } : {}) }}
                aria-pressed={ano === a}
                onClick={() => setAno(a)}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="fichas" role="group" aria-label="Meses">
            {mesesDoAno.map((m, i) => {
              const ligado = escolhidos.includes(m);
              const livre = disponiveis.includes(m);
              return (
                <button
                  key={m}
                  className={`ficha${ligado ? ' on' : ''}`}
                  style={{ height: 36, minWidth: 52, opacity: livre ? 1 : 0.4, ...(ligado ? { background: 'var(--menta)' } : {}) }}
                  aria-pressed={ligado}
                  disabled={!livre}
                  onClick={() => alternar(m)}
                >
                  {curto(i)}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="ficha" style={{ height: 40 }} onClick={alternarAnoTodo} disabled={disponiveis.length === 0}>
              {anoTodoMarcado ? `Tirar o ano de ${ano}` : `Ano todo (${ano})`}
            </button>
            <button
              className="acao"
              style={{ background: 'var(--menta)', height: 40, opacity: escolhidos.length === 0 || gerando ? 0.5 : 1 }}
              disabled={escolhidos.length === 0 || gerando}
              onClick={gerar}
            >
              {gerando ? 'Gerando…' : escolhidos.length === 0 ? 'Escolha um mês' : `Gerar PDF (${escolhidos.length} ${escolhidos.length === 1 ? 'mês' : 'meses'})`}
            </button>
          </div>
        </>
      )}

      {aviso && (
        <p className="texto-suave" role="status" style={{ margin: 0 }}>
          {aviso}
        </p>
      )}
    </section>
  );
}
