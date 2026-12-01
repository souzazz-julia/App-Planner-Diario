'use client';

import { IconeLixo, IconeMais } from '@/components/Icones';
import { formatarLitros } from '@/lib/datas';
import { usePlanner } from '@/lib/store';

const METAS = [1500, 2000, 2500, 3000];

export default function Ajustes() {
  const { dados, pronto, atualizar } = usePlanner();
  if (!pronto) return <main className="carregando" />;

  const { nome, metaAgua, remedios } = dados.ajustes;

  const mudarNome = (valor: string) => atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, nome: valor } }));
  const mudarMeta = (ml: number) => atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, metaAgua: ml } }));
  const mudarRemedio = (i: number, nome: string) =>
    atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, remedios: d.ajustes.remedios.map((r, j) => (j === i ? nome : r)) } }));
  const adicionarRemedio = () =>
    atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, remedios: [...d.ajustes.remedios, `Remédio ${d.ajustes.remedios.length + 1}`] } }));
  const removerRemedio = (i: number) =>
    atualizar((d) => ({
      ...d,
      ajustes: { ...d.ajustes, remedios: d.ajustes.remedios.filter((_, j) => j !== i) },
      remedios: Object.fromEntries(Object.entries(d.remedios).map(([dia, lista]) => [dia, lista.filter((_, j) => j !== i)])),
    }));

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Ajustes</h1>
      </div>

      <section className="card-branco">
        <label className="campo">
          <span style={{ fontSize: 15 }}>Seu nome</span>
          <input
            className="entrada menor"
            value={nome}
            onChange={(e) => mudarNome(e.target.value)}
            placeholder="Como o app vai te chamar"
            autoComplete="given-name"
          />
        </label>
      </section>

      <section className="card-branco">
        <h2 style={{ fontSize: 15 }}>Meta de água por dia</h2>
        <div className="fichas">
          {METAS.map((m) => (
            <button
              key={m}
              className={`ficha${metaAgua === m ? ' on' : ''}`}
              style={metaAgua === m ? { background: 'var(--aqua)' } : undefined}
              aria-pressed={metaAgua === m}
              onClick={() => mudarMeta(m)}
            >
              {formatarLitros(m)}
            </button>
          ))}
        </div>
        <label className="campo">
          <span className="texto-suave">Ou digite em ml</span>
          <input
            type="number"
            inputMode="numeric"
            min={250}
            step={50}
            className="entrada menor"
            value={metaAgua}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (v > 0) mudarMeta(v);
            }}
          />
        </label>
      </section>

      <section className="card-branco">
        <h2 style={{ fontSize: 15 }}>Remédios</h2>
        <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
          Esses nomes aparecem no card de remédios da tela Hoje.
        </p>
        {remedios.map((nome, i) => (
          <div key={i} style={{ display: 'flex', gap: 8 }}>
            <input
              className="entrada menor"
              aria-label={`Nome do remédio ${i + 1}`}
              value={nome}
              onChange={(e) => mudarRemedio(i, e.target.value)}
            />
            <button className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label={`Remover ${nome}`} onClick={() => removerRemedio(i)}>
              <IconeLixo />
            </button>
          </div>
        ))}
        <button className="acao" style={{ background: 'var(--lotus)', alignSelf: 'flex-start', height: 44 }} onClick={adicionarRemedio}>
          <IconeMais tamanho={16} espessura={2.4} /> Adicionar remédio
        </button>
      </section>

      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
        Por enquanto seus dados ficam salvos só neste aparelho. A sincronização entre celular e computador chega na próxima versão.
      </p>
    </main>
  );
}
