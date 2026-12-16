'use client';

import Link from 'next/link';
import CabecalhoFinancas from '@/components/CabecalhoFinancas';
import { isoDia } from '@/lib/datas';
import { dinheiro, mesDe, nomeDoMes, parcelasDoMes, resumoDoMes, somarMeses } from '@/lib/financas';
import { useAgora, usePlanner } from '@/lib/store';

const MESES_A_FRENTE = 6;

export default function Futuro() {
  const { dados, pronto, escolherMes } = usePlanner();
  const agora = useAgora(60000);

  if (!pronto || !agora) return <main className="carregando" />;

  const atual = mesDe(isoDia(agora));
  const meses = Array.from({ length: MESES_A_FRENTE }, (_, i) => somarMeses(atual, i + 1));

  return (
    <main className="tela">
      <CabecalhoFinancas titulo="Futuro" />
      <p className="texto-suave" style={{ fontSize: 13, lineHeight: 1.4, margin: 0 }}>
        Sobra prevista é o que entra menos o que já está marcado para sair: contas que se repetem, parcelas e a fatura do cartão. O resto entra conforme você anota.
      </p>

      {meses.map((mes) => {
        const r = resumoDoMes(dados.financas, mes);
        const parcelas = parcelasDoMes(dados.financas, mes);
        return (
          <Link
            key={mes}
            href="/financas"
            onClick={() => escolherMes(mes)}
            className="card-branco"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: 17, fontWeight: 800, textTransform: 'capitalize' }}>{nomeDoMes(mes)}</strong>
              <div style={{ textAlign: 'right' }}>
                <div className="texto-suave">sobra prevista</div>
                <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1, color: r.sobra < 0 ? 'var(--rosa-forte)' : undefined }}>
                  {dinheiro(r.sobra)}
                </div>
              </div>
            </div>
            <div className="fichas">
              <span className="etiqueta" style={{ background: 'var(--cinza)' }}>Entra {dinheiro(r.entradas)}</span>
              <span className="etiqueta" style={{ background: 'var(--aqua)' }}>Sai {dinheiro(r.gasto + r.aPagar)}</span>
              {parcelas > 0 && <span className="etiqueta" style={{ background: 'var(--lotus)' }}>Parcelas {dinheiro(parcelas)}</span>}
            </div>
          </Link>
        );
      })}
    </main>
  );
}
