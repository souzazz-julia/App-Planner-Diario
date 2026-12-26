'use client';

import CabecalhoFinancas from '@/components/CabecalhoFinancas';
import SeletorMes from '@/components/SeletorMes';
import { isoDia } from '@/lib/datas';
import { corDaCategoria, dinheiro, gastosPorCategoria, mesDe, somar, somarMeses } from '@/lib/financas';
import { useAgora, usePlanner } from '@/lib/store';

export default function Categorias() {
  const { dados, pronto, mesFinancas, escolherMes } = usePlanner();
  const agora = useAgora(60000);

  if (!pronto || !agora) return <main className="carregando" />;

  const mes = mesFinancas ?? mesDe(isoDia(agora));
  const categorias = gastosPorCategoria(dados.financas, mes);
  const total = somar(categorias.map((c) => ({ valor: c.total })));
  const maior = categorias[0]?.total ?? 0;

  return (
    <main className="tela">
      <CabecalhoFinancas titulo="Categorias" />
      <SeletorMes mes={mes} trocar={(n) => escolherMes(somarMeses(mes, n))} />

      <section className="card-branco">
        <span className="texto-suave">Gasto e previsto no mês</span>
        <div className="sobra" style={{ fontSize: 32 }}>{dinheiro(total)}</div>
      </section>

      {categorias.length === 0 && <p className="vazio">Nenhum gasto neste mês ainda.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '0 2px' }}>
        {categorias.map((c) => (
          <div key={c.nome} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <strong style={{ fontSize: 15, fontWeight: 800 }}>{c.nome}</strong>
              <span className="texto-suave" style={{ fontSize: 13 }}>
                {dinheiro(c.total)} · {Math.round((c.total / total) * 100)}%
              </span>
            </div>
            <div className="barra-categoria">
              <span style={{ width: `${(c.total / maior) * 100}%`, background: corDaCategoria(c.nome) }} />
            </div>
          </div>
        ))}
      </div>

      <p className="texto-suave" style={{ fontSize: 12, lineHeight: 1.4, margin: 0 }}>
        As compras do cartão entram na categoria pelo dia da compra. No Mês, a fatura aparece como uma linha só. Transferências entre as suas contas não entram aqui.
      </p>
    </main>
  );
}
