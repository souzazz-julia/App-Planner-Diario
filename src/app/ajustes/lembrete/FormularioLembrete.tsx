'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconeFechar, IconeLixo } from '@/components/Icones';
import { SIGLAS_DIAS, resumoDias } from '@/lib/lembretes';
import { type Dados, type Lembrete, novoId, usePlanner } from '@/lib/store';

const TODOS = [0, 1, 2, 3, 4, 5, 6];
const ATALHOS = [
  { rotulo: 'Todos', dias: TODOS },
  { rotulo: 'Seg a sex', dias: [1, 2, 3, 4, 5] },
  { rotulo: 'Fim de semana', dias: [0, 6] },
];

export default function FormularioLembrete() {
  const { dados, pronto, atualizar } = usePlanner();
  const params = useSearchParams();
  if (!pronto) return <main className="carregando" />;
  // A chave muda a cada abertura (parâmetro "n"), então o formulário sempre começa limpo.
  return <Carregado key={params.toString()} dados={dados} atualizar={atualizar} />;
}

function Carregado({ dados, atualizar }: { dados: Dados; atualizar: ReturnType<typeof usePlanner>['atualizar'] }) {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get('id');
  const existente = id ? dados.lembretes.find((l) => l.id === id) : undefined;
  const remedios = dados.ajustes.remedios;

  const [tipo, setTipo] = useState<Lembrete['tipo']>(existente?.tipo ?? (params.get('tipo') === 'remedio' ? 'remedio' : 'agua'));
  const [remedio, setRemedio] = useState(existente?.remedio ?? 0);
  const [horario, setHorario] = useState(existente?.horario ?? '09:00');
  const [dias, setDias] = useState<number[]>(existente?.dias ?? TODOS);

  const agua = tipo === 'agua';
  const semRemedios = !agua && remedios.length === 0;
  const podeSalvar = dias.length > 0 && !!horario && !semRemedios;

  const alternarDia = (d: number) =>
    setDias((atual) => (atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d].sort((a, b) => a - b)));

  const salvar = () => {
    if (!podeSalvar) return;
    const lembrete: Lembrete = {
      id: existente?.id ?? novoId(),
      tipo,
      remedio: agua ? 0 : remedio,
      horario,
      dias,
      ativo: existente?.ativo ?? true,
    };
    atualizar((d) => ({
      ...d,
      lembretes: existente ? d.lembretes.map((l) => (l.id === lembrete.id ? lembrete : l)) : [...d.lembretes, lembrete],
    }));
    router.push('/ajustes');
  };

  const apagar = () => {
    if (!existente || !confirm('Apagar este lembrete?')) return;
    atualizar((d) => ({ ...d, lembretes: d.lembretes.filter((l) => l.id !== existente.id) }));
    router.push('/ajustes');
  };

  return (
    <>
      <main className="tela" style={{ gap: 18 }}>
        <div className="linha-topo">
          <Link href="/ajustes" className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Fechar">
            <IconeFechar />
          </Link>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{existente ? 'Editar lembrete' : 'Novo lembrete'}</h1>
          <span style={{ width: 44 }} />
        </div>

        <div className="alternador" role="group" aria-label="Lembrete de">
          <button className={agua ? 'on' : ''} style={agua ? { background: 'var(--aqua)' } : undefined} aria-pressed={agua} onClick={() => setTipo('agua')}>
            Água
          </button>
          <button className={!agua ? 'on' : ''} style={!agua ? { background: 'var(--lotus)' } : undefined} aria-pressed={!agua} onClick={() => setTipo('remedio')}>
            Remédio
          </button>
        </div>

        {!agua && (
          <div className="campo">
            <span className="rotulo">Qual remédio?</span>
            {semRemedios ? (
              <p className="erro">Cadastre um remédio nos Ajustes primeiro.</p>
            ) : (
              <div className="fichas">
                {remedios.map((nome, i) => (
                  <button
                    key={i}
                    className={`ficha${remedio === i ? ' on' : ''}`}
                    style={remedio === i ? { background: 'var(--lotus)' } : undefined}
                    aria-pressed={remedio === i}
                    onClick={() => setRemedio(i)}
                  >
                    {nome}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <label className="campo">
          <span>Horário</span>
          <input type="time" className="entrada" value={horario} onChange={(e) => setHorario(e.target.value)} />
        </label>

        <section className="card-branco" style={{ gap: 10 }}>
          <div className="cabecalho-card">
            <span className="rotulo">Dias</span>
            <span className="texto-suave">{resumoDias(dias)}</span>
          </div>
          <div className="semana" style={{ gap: 6 }}>
            {SIGLAS_DIAS.map((s, d) => {
              const on = dias.includes(d);
              return (
                <button
                  key={d}
                  className="dia"
                  style={{
                    height: 44,
                    background: on ? 'var(--lirio)' : '#FFFFFF',
                    borderColor: on ? 'var(--tinta)' : 'var(--borda)',
                  }}
                  aria-pressed={on}
                  aria-label={['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][d]}
                  onClick={() => alternarDia(d)}
                >
                  <span className="numero" style={{ fontSize: 15 }}>{s}</span>
                </button>
              );
            })}
          </div>
          <div className="fichas">
            {ATALHOS.map((a) => (
              <button key={a.rotulo} className="ficha" onClick={() => setDias(a.dias)}>
                {a.rotulo}
              </button>
            ))}
          </div>
        </section>

        {existente && (
          <button className="acao" style={{ background: 'var(--cinza)', alignSelf: 'flex-start', height: 44 }} onClick={apagar}>
            <IconeLixo /> Apagar lembrete
          </button>
        )}
      </main>

      <div className="rodape-fixo">
        <div>
          <button className="botao-principal" disabled={!podeSalvar} onClick={salvar}>
            {existente ? 'Salvar alterações' : 'Salvar lembrete'}
          </button>
        </div>
      </div>
    </>
  );
}
