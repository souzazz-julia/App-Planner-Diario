'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IconeCheck, IconeFechar, IconeLixo } from '@/components/Icones';
import { ESFORCOS, GRUPOS, IMPORTANCIAS, haQuanto, quadrante } from '@/lib/caixa';
import { type Esforco, type Importancia, useAgora, usePlanner } from '@/lib/store';

export default function Triagem() {
  const { dados, pronto, atualizar } = usePlanner();
  const agora = useAgora(60000);
  const [puladas, setPuladas] = useState<string[]>([]);
  const [feitas, setFeitas] = useState(0);
  const [esforco, setEsforco] = useState<Esforco | null>(null);
  const [importancia, setImportancia] = useState<Importancia | null>(null);

  if (!pronto || !agora) return <main className="carregando" />;

  // Fila: anotações ainda sem triagem, das mais antigas para as mais novas
  const fila = dados.caixa
    .filter((a) => !a.esforco || !a.importancia)
    .sort((a, b) => a.criada.localeCompare(b.criada));
  const restantes = fila.filter((a) => !puladas.includes(a.id));
  const atual = restantes[0];
  const total = feitas + fila.length;
  const posicao = feitas + puladas.length + 1;

  const limpar = () => {
    setEsforco(null);
    setImportancia(null);
  };

  const proxima = () => {
    if (!atual || !esforco || !importancia) return;
    atualizar((d) => ({ ...d, caixa: d.caixa.map((a) => (a.id === atual.id ? { ...a, esforco, importancia } : a)) }));
    setFeitas((n) => n + 1);
    limpar();
  };

  const pular = () => {
    if (!atual) return;
    setPuladas((p) => [...p, atual.id]);
    limpar();
  };

  const apagar = () => {
    if (!atual || !confirm('Apagar esta anotação?')) return;
    atualizar((d) => ({ ...d, caixa: d.caixa.filter((a) => a.id !== atual.id) }));
    limpar();
  };

  const destino = GRUPOS.find((g) => g.q === quadrante(esforco, importancia))!;

  return (
    <>
      <main className="tela" style={{ gap: 18, paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}>
        <div className="linha-topo">
          <Link href="/caixa" className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Fechar">
            <IconeFechar />
          </Link>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Triagem</h1>
          <span style={{ width: 44, fontSize: 13, fontWeight: 800, textAlign: 'right' }}>
            {atual ? `${Math.min(posicao, total)}/${total}` : ''}
          </span>
        </div>

        <div className="barra-progresso" aria-hidden>
          <span style={{ width: `${total ? ((posicao - 1) / total) * 100 : 100}%` }} />
        </div>

        {atual ? (
          <>
            <div className="cartao-triagem">
              <strong>{atual.texto}</strong>
              <span className="texto-suave" style={{ fontWeight: 600, fontSize: 13 }}>anotado {haQuanto(atual.criada, agora)}</span>
            </div>

            <div className="campo">
              <span className="rotulo" style={{ fontSize: 14 }}>Quanto esforço?</span>
              <div className="opcoes-triagem" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                {ESFORCOS.map((e) => (
                  <button
                    key={e.valor}
                    className={`opcao-triagem${esforco === e.valor ? ' on' : ''}`}
                    style={esforco === e.valor ? { background: 'var(--aqua)', minHeight: 64 } : { minHeight: 64 }}
                    aria-pressed={esforco === e.valor}
                    onClick={() => setEsforco(e.valor)}
                  >
                    <strong>{e.rotulo}</strong>
                    <span>{e.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="campo">
              <span className="rotulo" style={{ fontSize: 14 }}>Quão importante?</span>
              <div className="opcoes-triagem" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                {IMPORTANCIAS.map((i) => (
                  <button
                    key={i.valor}
                    className={`opcao-triagem${importancia === i.valor ? ' on' : ''}`}
                    style={importancia === i.valor ? { background: 'var(--lotus)' } : undefined}
                    aria-pressed={importancia === i.valor}
                    onClick={() => setImportancia(i.valor)}
                  >
                    <strong>{i.rotulo}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div className="resultado" style={{ background: destino.q === 'triar' ? 'var(--cinza)' : destino.cor }} aria-live="polite">
              <small>Vai para</small>
              <strong>{destino.q === 'triar' ? 'Responda as duas perguntas' : destino.titulo}</strong>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center', paddingTop: 60 }}>
            <span style={{ width: 72, height: 72, borderRadius: 36, background: 'var(--menta)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconeCheck tamanho={34} espessura={3} />
            </span>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              {fila.length === 0 && feitas === 0 ? 'Nada para triar' : 'Caixa triada!'}
            </h2>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--suave)', maxWidth: 280 }}>
              {feitas > 0
                ? `${feitas} ${feitas === 1 ? 'anotação ganhou' : 'anotações ganharam'} um lugar.${puladas.length ? ' As puladas continuam esperando na caixa.' : ''}`
                : puladas.length
                  ? 'As puladas continuam esperando na caixa.'
                  : 'Quando anotar algo novo, ele aparece aqui.'}
            </p>
          </div>
        )}
      </main>

      <div className="rodape-fixo">
        {atual ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="botao-icone" style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--cinza)' }} aria-label="Apagar anotação" onClick={apagar}>
              <IconeLixo tamanho={20} />
            </button>
            <button className="acao" style={{ height: 52, padding: '0 18px', borderRadius: 16, background: 'var(--cinza)', fontSize: 15 }} onClick={pular}>
              Pular
            </button>
            <button className="botao-principal" style={{ flex: 1 }} disabled={!esforco || !importancia} onClick={proxima}>
              Próxima
            </button>
          </div>
        ) : (
          <div>
            <Link href="/caixa" className="botao-principal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
              Ver a caixa organizada
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
