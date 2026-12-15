'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconeFechar, IconeLixo, IconeSino } from '@/components/Icones';
import { DIAS_CURTOS, DIAS_LONGOS, dataCurta, deIso, formatarDuracao, isoDia, paraHora, paraMinutos } from '@/lib/datas';
import { apagarSoUmDia, resumoRepeticao } from '@/lib/ocorrencias';
import { type Item, type Tipo, novoId, usePlanner } from '@/lib/store';

const CORES = [
  { nome: 'Rosa', valor: '#F2C7DB' },
  { nome: 'Lilás', valor: '#CBB7F5' },
  { nome: 'Azul', valor: '#B8E8EE' },
  { nome: 'Azul forte', valor: '#7ADDF2' },
  { nome: 'Verde', valor: '#BFE8C8' },
];

const DURACOES = [15, 30, 60, 90, 120];

const ALERTAS = [
  { min: 0, rotulo: 'Na hora' },
  { min: 5, rotulo: '5 min antes' },
  { min: 15, rotulo: '15 min antes' },
  { min: 60, rotulo: '1h antes' },
  { min: 1440, rotulo: '1 dia antes' },
];

/** Próxima hora cheia, para sugerir um começo. */
function proximaHora(): string {
  const d = new Date();
  return paraHora((d.getHours() + 1) * 60);
}

export default function Formulario() {
  const { dados, pronto, atualizar } = usePlanner();
  const params = useSearchParams();
  if (!pronto) return <main className="carregando" />;
  // A chave muda a cada abertura (parâmetro "n"), então o formulário sempre começa limpo.
  return <FormularioCarregado key={params.toString()} itens={dados.itens} atualizar={atualizar} />;
}

function FormularioCarregado({
  itens,
  atualizar,
}: {
  itens: Item[];
  atualizar: ReturnType<typeof usePlanner>['atualizar'];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const idEditando = params.get('id');
  const existente = idEditando ? itens.find((it) => it.id === idEditando) : undefined;

  const [tipo, setTipo] = useState<Tipo>(existente?.tipo ?? (params.get('tipo') === 'evento' ? 'evento' : 'tarefa'));
  const [titulo, setTitulo] = useState(existente?.titulo ?? params.get('titulo') ?? '');
  // Veio de uma anotação da caixa? Ao salvar, a anotação vira esta tarefa e sai da caixa.
  const idAnotacao = existente ? null : params.get('anotacao');
  // Para onde voltar ao salvar, apagar ou fechar
  const destino = params.get('de') === 'caixa' ? '/caixa' : '/';
  const [cor, setCor] = useState(existente?.cor ?? (tipo === 'evento' ? '#CBB7F5' : '#F2C7DB'));
  const ehData = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
  // Abriu um item que se repete a partir de um dia da semana? Então dá para mudar só aquele dia.
  const ocorrenciaParam = params.get('ocorrencia');
  const ocorrencia = existente?.repetir?.length && ehData(ocorrenciaParam) ? ocorrenciaParam : null;
  const diaSugerido = params.get('dia');
  const [dia, setDia] = useState(
    ocorrencia ?? existente?.dia ?? (ehData(diaSugerido) ? diaSugerido : isoDia(new Date())),
  );
  // Pergunta "só este dia ou todos?" aberta ao salvar ou apagar
  const [pergunta, setPergunta] = useState<'salvar' | 'apagar' | null>(null);
  const [inicio, setInicio] = useState(existente?.inicio ?? proximaHora());
  const [fim, setFim] = useState(existente?.fim ?? paraHora(paraMinutos(proximaHora()) + 60));
  const [alertas, setAlertas] = useState<number[]>(existente?.alertas ?? [0]);
  const [temPrazo, setTemPrazo] = useState(!!existente?.prazo);
  const [prazo, setPrazo] = useState(existente?.prazo ?? isoDia(new Date()));
  const [notas, setNotas] = useState(existente?.notas ?? '');
  const [repetir, setRepetir] = useState<number[]>(existente?.repetir ?? []);
  const repete = repetir.length > 0;

  const duracao = paraMinutos(fim) - paraMinutos(inicio);
  const tarefa = tipo === 'tarefa';
  const podeSalvar = titulo.trim().length > 0 && duracao > 0;

  const alternarAlerta = (min: number) =>
    setAlertas((a) => (a.includes(min) ? a.filter((x) => x !== min) : [...a, min].sort((x, y) => x - y)));

  const salvar = (escopo?: 'um' | 'todos') => {
    if (!podeSalvar) return;
    if (existente && ocorrencia && !escopo) {
      setPergunta('salvar');
      return;
    }
    if (existente && ocorrencia && escopo === 'um') {
      // Vira um item avulso nesse dia, e a série pula esse dia
      const avulso: Item = {
        id: novoId(),
        tipo,
        titulo: titulo.trim(),
        dia,
        inicio,
        fim,
        cor,
        alertas,
        prazo: tarefa && temPrazo ? prazo : null,
        notas: notas.trim(),
        feita: tarefa && (existente.feitasEm ?? []).includes(ocorrencia),
        repetir: null,
        feitasEm: [],
        excecoes: [],
      };
      atualizar((d) => {
        const semEsseDia = apagarSoUmDia(d, existente.id, ocorrencia);
        return { ...semEsseDia, itens: [...semEsseDia.itens, avulso] };
      });
      router.push(destino);
      return;
    }
    const item: Item = {
      id: existente?.id ?? novoId(),
      tipo,
      titulo: titulo.trim(),
      // Mudando todos a partir de um dia escolhido: a série continua começando onde começava,
      // a não ser que você tenha mudado a data
      dia: existente && ocorrencia && dia === ocorrencia ? existente.dia : dia,
      inicio,
      fim,
      cor,
      alertas,
      prazo: tarefa && temPrazo ? prazo : null,
      notas: notas.trim(),
      feita: tarefa && !repete ? existente?.feita ?? false : false,
      repetir: repete ? repetir : null,
      feitasEm: repete ? existente?.feitasEm ?? [] : [],
      excecoes: repete ? existente?.excecoes ?? [] : [],
    };
    atualizar((d) => ({
      ...d,
      itens: existente ? d.itens.map((it) => (it.id === item.id ? item : it)) : [...d.itens, item],
      caixa: idAnotacao ? d.caixa.filter((a) => a.id !== idAnotacao) : d.caixa,
    }));
    router.push(destino);
  };

  const apagar = (escopo?: 'um' | 'todos') => {
    if (!existente) return;
    if (ocorrencia && !escopo) {
      setPergunta('apagar');
      return;
    }
    if (ocorrencia && escopo === 'um') {
      atualizar((d) => apagarSoUmDia(d, existente.id, ocorrencia));
      router.push(destino);
      return;
    }
    if (ocorrencia && escopo === 'todos') {
      atualizar((d) => ({ ...d, itens: d.itens.filter((it) => it.id !== existente.id) }));
      router.push(destino);
      return;
    }
    const nome = existente.tipo === 'tarefa' ? 'esta tarefa' : 'este evento';
    const pergunta = existente.repetir?.length ? `Apagar ${nome} em todos os dias em que se repete?` : `Apagar "${existente.titulo}"?`;
    if (!confirm(pergunta)) return;
    atualizar((d) => ({ ...d, itens: d.itens.filter((it) => it.id !== existente.id) }));
    router.push(destino);
  };

  const titulo_tela = existente ? (tarefa ? 'Editar tarefa' : 'Editar evento') : tarefa ? 'Nova tarefa' : 'Novo evento';

  return (
    <>
      <main className="tela" style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))', gap: 18 }}>
        <div className="linha-topo">
          <Link href={destino} className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Fechar">
            <IconeFechar />
          </Link>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{titulo_tela}</h1>
          <span style={{ width: 44 }} />
        </div>

        <div className="alternador" role="group" aria-label="Tipo">
          <button className={tarefa ? 'on' : ''} style={tarefa ? { background: 'var(--lotus)' } : undefined} aria-pressed={tarefa} onClick={() => setTipo('tarefa')}>
            Tarefa
          </button>
          <button className={!tarefa ? 'on' : ''} style={!tarefa ? { background: 'var(--lirio)' } : undefined} aria-pressed={!tarefa} onClick={() => setTipo('evento')}>
            Evento
          </button>
        </div>

        <label className="campo">
          <span>Título</span>
          <input
            className="entrada"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={tarefa ? 'Ex.: Estudar SQL' : 'Ex.: Consulta no dentista'}
            autoFocus={!existente}
          />
        </label>

        <div className="campo">
          <span className="rotulo">Cor</span>
          <div className="cores">
            {CORES.map((c) => (
              <button
                key={c.valor}
                className={`cor${cor === c.valor ? ' on' : ''}`}
                style={{ background: c.valor }}
                aria-label={c.nome}
                aria-pressed={cor === c.valor}
                onClick={() => setCor(c.valor)}
              />
            ))}
          </div>
        </div>

        <section className="card-branco">
          <label className="campo">
            <span>{repete ? 'Começa em' : 'Dia'}</span>
            <input type="date" className="entrada menor" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
          <div className="duas-colunas">
            <label className="campo">
              <span>Começa</span>
              <input type="time" className="entrada menor" value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </label>
            <label className="campo">
              <span>Termina</span>
              <input type="time" className="entrada menor" value={fim} onChange={(e) => setFim(e.target.value)} />
            </label>
          </div>
          <div className="campo">
            <span className="rotulo">
              Duração:{' '}
              <span style={{ color: duracao > 0 ? 'var(--azul-forte)' : 'var(--rosa-forte)' }}>
                {duracao > 0 ? formatarDuracao(duracao) : 'o fim está antes do começo'}
              </span>
            </span>
            <div className="fichas">
              {DURACOES.map((m) => (
                <button
                  key={m}
                  className={`ficha${duracao === m ? ' on' : ''}`}
                  style={duracao === m ? { background: 'var(--aqua)' } : undefined}
                  aria-pressed={duracao === m}
                  onClick={() => setFim(paraHora(paraMinutos(inicio) + m))}
                >
                  {formatarDuracao(m)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card-branco" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <span className="rotulo" style={{ display: 'block' }}>Repetir</span>
              <span className="texto-suave" style={{ fontWeight: 600 }}>
                {repete ? resumoRepeticao(repetir) : 'Acontece só uma vez'}
              </span>
            </div>
            <button
              role="switch"
              aria-checked={repete}
              aria-label="Repetir"
              className={`interruptor${repete ? ' on' : ''}`}
              onClick={() => setRepetir(repete ? [] : [deIso(dia).getDay()])}
            >
              <span />
            </button>
          </div>
          {repete && (
            <>
              <div className="semana" style={{ gap: 6 }}>
                {DIAS_CURTOS.map((sigla, d) => {
                  const on = repetir.includes(d);
                  return (
                    <button
                      key={d}
                      className="dia"
                      style={{ height: 44, background: on ? 'var(--lirio)' : '#FFFFFF', borderColor: on ? 'var(--tinta)' : 'var(--borda)' }}
                      aria-pressed={on}
                      aria-label={DIAS_LONGOS[d]}
                      onClick={() =>
                        setRepetir((r) => {
                          const novo = r.includes(d) ? r.filter((x) => x !== d) : [...r, d].sort((a, b) => a - b);
                          return novo.length ? novo : r; // pelo menos um dia
                        })
                      }
                    >
                      <span className="numero" style={{ fontSize: 15 }}>{sigla}</span>
                    </button>
                  );
                })}
              </div>
              <div className="fichas">
                <button className="ficha" onClick={() => setRepetir([0, 1, 2, 3, 4, 5, 6])}>Todo dia</button>
                <button className="ficha" onClick={() => setRepetir([1, 2, 3, 4, 5])}>Seg a sex</button>
                <button className="ficha" onClick={() => setRepetir([0, 6])}>Fim de semana</button>
              </div>
            </>
          )}
        </section>

        <section className="card-branco" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconeSino tamanho={18} espessura={2.2} />
            <span className="rotulo">Alertas</span>
            <span className="texto-suave" style={{ fontWeight: 600 }}>pode escolher mais de um</span>
          </div>
          <div className="fichas">
            {ALERTAS.map((a) => {
              const on = alertas.includes(a.min);
              return (
                <button
                  key={a.min}
                  className={`ficha${on ? ' on' : ''}`}
                  style={on ? { background: 'var(--lirio)' } : undefined}
                  aria-pressed={on}
                  onClick={() => alternarAlerta(a.min)}
                >
                  {a.rotulo}
                </button>
              );
            })}
          </div>
        </section>

        {tarefa && (
          <section className="card-branco" style={{ gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <span className="rotulo" style={{ display: 'block' }}>Prazo</span>
                <span className="texto-suave" style={{ fontWeight: 600 }}>Data limite para terminar a tarefa</span>
              </div>
              <button
                role="switch"
                aria-checked={temPrazo}
                aria-label="Tem prazo"
                className={`interruptor${temPrazo ? ' on' : ''}`}
                onClick={() => setTemPrazo((v) => !v)}
              >
                <span />
              </button>
            </div>
            {temPrazo && (
              <input type="date" className="entrada menor" aria-label="Data do prazo" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
            )}
          </section>
        )}

        <label className="campo">
          <span>Notas</span>
          <textarea
            className="entrada"
            rows={4}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Algo para lembrar quando abrir o card..."
          />
        </label>

        {existente && (
          <button className="botao-apagar" onClick={() => apagar()}>
            <IconeLixo /> {tarefa ? 'Apagar tarefa' : 'Apagar evento'}
          </button>
        )}
      </main>

      <div className="rodape-fixo">
        <div>
          <button className="botao-principal" disabled={!podeSalvar} onClick={() => salvar()}>
            {existente ? 'Salvar alterações' : tarefa ? 'Salvar tarefa' : 'Salvar evento'}
          </button>
        </div>
      </div>

      {pergunta && ocorrencia && (
        <div className="fundo-escolha" onClick={() => setPergunta(null)}>
          <div className="escolha" role="dialog" aria-modal="true" aria-labelledby="titulo-escolha" onClick={(e) => e.stopPropagation()}>
            <h2 id="titulo-escolha">
              {pergunta === 'salvar' ? 'Mudar só este dia ou todos?' : 'Apagar só este dia ou todos?'}
            </h2>
            <p>
              {tarefa ? 'Esta tarefa' : 'Este evento'} se repete ({resumoRepeticao(existente!.repetir!)}).
            </p>
            <button
              className="botao-principal"
              onClick={() => (pergunta === 'salvar' ? salvar('um') : apagar('um'))}
            >
              Só {dataCurta(deIso(ocorrencia))}
            </button>
            <button
              className="botao-secundario"
              onClick={() => (pergunta === 'salvar' ? salvar('todos') : apagar('todos'))}
            >
              Todos os dias
            </button>
            <button className="botao-texto" onClick={() => setPergunta(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </>
  );
}
