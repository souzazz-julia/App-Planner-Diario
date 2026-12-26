'use client';

import { useRouter } from 'next/navigation';
import SecaoExportarFinancas from '@/components/SecaoExportarFinancas';
import SecaoNotificacoes from '@/components/SecaoNotificacoes';
import SecaoPdfFinancas from '@/components/SecaoPdfFinancas';
import { IconeLixo, IconeMais, IconeSino } from '@/components/Icones';
import { resumoDias, tituloLembrete } from '@/lib/lembretes';
import { formatarLitros } from '@/lib/datas';
import { usePlanner } from '@/lib/store';

const METAS = [1500, 2000, 2500, 3000];

export default function Ajustes() {
  const { dados, pronto, atualizar } = usePlanner();
  const router = useRouter();
  if (!pronto) return <main className="carregando" />;

  const { nome, metaAgua, remedios, botoesAgua } = dados.ajustes;

  const mudarNome = (valor: string) => atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, nome: valor } }));
  const mudarMeta = (ml: number) => atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, metaAgua: ml } }));
  const mudarBotoes = (mudar: (b: number[]) => number[]) =>
    atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, botoesAgua: mudar(d.ajustes.botoesAgua) } }));
  const mudarRemedio = (i: number, nome: string) =>
    atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, remedios: d.ajustes.remedios.map((r, j) => (j === i ? nome : r)) } }));
  const adicionarRemedio = () =>
    atualizar((d) => ({ ...d, ajustes: { ...d.ajustes, remedios: [...d.ajustes.remedios, `Remédio ${d.ajustes.remedios.length + 1}`] } }));
  const removerRemedio = (i: number) =>
    atualizar((d) => ({
      ...d,
      ajustes: { ...d.ajustes, remedios: d.ajustes.remedios.filter((_, j) => j !== i) },
      remedios: Object.fromEntries(Object.entries(d.remedios).map(([dia, lista]) => [dia, lista.filter((_, j) => j !== i)])),
      // Lembretes desse remédio somem; os dos remédios seguintes acompanham a nova posição
      lembretes: d.lembretes
        .filter((l) => !(l.tipo === 'remedio' && l.remedio === i))
        .map((l) => (l.tipo === 'remedio' && l.remedio > i ? { ...l, remedio: l.remedio - 1 } : l)),
    }));
  const alternarLembrete = (id: string) =>
    atualizar((d) => ({ ...d, lembretes: d.lembretes.map((l) => (l.id === id ? { ...l, ativo: !l.ativo } : l)) }));
  const abrirLembrete = (query: string) => router.push(`/ajustes/lembrete?${query}&n=${Date.now()}`);
  const ordenados = [...dados.lembretes].sort((a, b) =>
    a.tipo !== b.tipo ? (a.tipo === 'agua' ? -1 : 1) : a.remedio - b.remedio || a.horario.localeCompare(b.horario),
  );

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Ajustes</h1>
      </div>

      <SecaoNotificacoes />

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
        <h2 style={{ fontSize: 15 }}>Botões de água</h2>
        <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
          Quantidades que aparecem no card de água da tela Hoje (em ml). Até 3 botões.
        </p>
        {botoesAgua.map((ml, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="number"
              inputMode="numeric"
              min={10}
              step={10}
              className="entrada menor"
              aria-label={`Quantidade do botão ${i + 1} em ml`}
              value={ml || ''}
              onChange={(e) => {
                const v = Math.max(0, Math.round(Number(e.target.value)));
                mudarBotoes((b) => b.map((x, j) => (j === i ? v : x)));
              }}
            />
            <span className="texto-suave">ml</span>
            {botoesAgua.length > 1 && (
              <button
                className="botao-icone"
                style={{ background: 'var(--cinza)' }}
                aria-label={`Remover botão de ${ml} ml`}
                onClick={() => mudarBotoes((b) => b.filter((_, j) => j !== i))}
              >
                <IconeLixo />
              </button>
            )}
          </div>
        ))}
        {botoesAgua.length < 3 && (
          <button
            className="acao"
            style={{ background: 'var(--aqua)', alignSelf: 'flex-start', height: 44 }}
            onClick={() => mudarBotoes((b) => [...b, 300])}
          >
            <IconeMais tamanho={16} espessura={2.4} /> Adicionar botão
          </button>
        )}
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

      <section className="card-branco">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <IconeSino tamanho={18} espessura={2.2} />
          <h2 style={{ fontSize: 15 }}>Lembretes de água e remédios</h2>
        </div>
        {ordenados.length === 0 ? (
          <p className="vazio" style={{ padding: '4px 0' }}>Nenhum lembrete ainda.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ordenados.map((l) => (
              <div
                key={l.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, borderRadius: 14, padding: '6px 8px 6px 12px',
                  background: l.ativo ? (l.tipo === 'agua' ? 'var(--aqua)' : 'var(--lotus)') : 'var(--cinza)',
                  color: l.ativo ? 'var(--tinta)' : 'var(--suave)',
                }}
              >
                <button
                  onClick={() => abrirLembrete(`id=${l.id}`)}
                  aria-label={`Editar lembrete: ${tituloLembrete(l, remedios)} às ${l.horario}`}
                  style={{ flex: 1, minWidth: 0, border: 'none', background: 'none', padding: '4px 0', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, color: 'inherit' }}
                >
                  <strong style={{ fontSize: 18, fontWeight: 800 }}>{l.horario}</strong>
                  <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>{tituloLembrete(l, remedios)}</span>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{resumoDias(l.dias)}</span>
                  </span>
                </button>
                <button
                  role="switch"
                  aria-checked={l.ativo}
                  aria-label={`${l.ativo ? 'Desligar' : 'Ligar'} lembrete das ${l.horario}`}
                  className={`interruptor${l.ativo ? ' on' : ''}`}
                  onClick={() => alternarLembrete(l.id)}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="acao" style={{ background: 'var(--aqua)', height: 44 }} onClick={() => abrirLembrete('tipo=agua')}>
            <IconeMais tamanho={16} espessura={2.4} /> Lembrete de água
          </button>
          <button className="acao" style={{ background: 'var(--lotus)', height: 44 }} onClick={() => abrirLembrete('tipo=remedio')}>
            <IconeMais tamanho={16} espessura={2.4} /> Lembrete de remédio
          </button>
        </div>
      </section>

      <SecaoPdfFinancas />
      <SecaoExportarFinancas />

      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
        Por enquanto seus dados ficam salvos só neste aparelho. A sincronização entre celular e computador chega na próxima versão.
      </p>
    </main>
  );
}
