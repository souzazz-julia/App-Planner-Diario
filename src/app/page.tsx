'use client';

import Link from 'next/link';
import LinhaDoTempo from '@/components/LinhaDoTempo';
import { IconeCeu, IconeCheck, IconeDesfazer, IconeRelogio, IconeSino } from '@/components/Icones';
import {
  DIAS_CURTOS, dataPorExtenso, diasDaSemana, ehDia, formatarLitros, isoDia, paraMinutos, saudacao,
} from '@/lib/datas';
import { useAgora, usePlanner } from '@/lib/store';

export default function Hoje() {
  const { dados, pronto, atualizar } = usePlanner();
  const agora = useAgora();

  if (!pronto || !agora) return <main className="carregando" />;

  const hoje = isoDia(agora);
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const meta = dados.ajustes.metaAgua;
  const nome = dados.ajustes.nome.trim();

  // Água
  const registros = dados.agua[hoje] ?? [];
  const totalAgua = registros.reduce((s, v) => s + v, 0);
  const porcentagem = Math.round((totalAgua / meta) * 100);
  const nivel = Math.min(totalAgua / meta, 1);
  const beber = (ml: number) =>
    atualizar((d) => ({ ...d, agua: { ...d.agua, [hoje]: [...(d.agua[hoje] ?? []), ml] } }));
  const desfazer = () =>
    atualizar((d) => ({ ...d, agua: { ...d.agua, [hoje]: (d.agua[hoje] ?? []).slice(0, -1) } }));

  // Remédios
  const nomes = dados.ajustes.remedios;
  const tomados = nomes.map((_, i) => dados.remedios[hoje]?.[i] ?? false);
  const alternarRemedio = (i: number) =>
    atualizar((d) => {
      const lista = nomes.map((_, j) => d.remedios[hoje]?.[j] ?? false);
      lista[i] = !lista[i];
      return { ...d, remedios: { ...d.remedios, [hoje]: lista } };
    });

  // Semana
  const semana = diasDaSemana(agora);

  // Itens de hoje e o próximo
  const itensHoje = dados.itens.filter((it) => it.dia === hoje);
  const proximo = [...itensHoje]
    .filter((it) => paraMinutos(it.inicio) > agoraMin && !(it.tipo === 'tarefa' && it.feita))
    .sort((a, b) => paraMinutos(a.inicio) - paraMinutos(b.inicio))[0];
  const tarefas = itensHoje.filter((it) => it.tipo === 'tarefa');
  const feitas = tarefas.filter((it) => it.feita).length;

  // Copo: área interna vai de y=4 a y=105 (101 de altura)
  const alturaAgua = Math.round(101 * nivel);

  return (
    <main className="tela">
      <div className="linha-topo">
        <span className="data-topo">{dataPorExtenso(agora)}</span>
        <Link href="/lembretes" className="botao-icone" style={{ background: 'var(--lotus)' }} aria-label="Lembretes">
          <IconeSino />
        </Link>
      </div>

      <div className="saudacao">
        <div>
          {nome ? (
            <h1>{saudacao(agora)},<br /><span>{nome}!</span></h1>
          ) : (
            <h1>{saudacao(agora)}!</h1>
          )}
          {nome ? (
            <p>Um gole de cada vez.</p>
          ) : (
            <p><Link href="/ajustes" style={{ fontWeight: 700 }}>Como quer ser chamada?</Link></p>
          )}
        </div>
        <IconeCeu dia={ehDia(agora)} />
      </div>

      <div className="semana">
        {semana.map((d, i) => {
          const iso = isoDia(d);
          const estado = iso < hoje ? 'passado' : iso === hoje ? 'hoje' : 'futuro';
          const bateuMeta = (dados.agua[iso] ?? []).reduce((s, v) => s + v, 0) >= meta;
          return (
            <div key={iso} className={`dia ${estado}`} aria-current={estado === 'hoje' ? 'date' : undefined}>
              <span className="sigla">{DIAS_CURTOS[i]}</span>
              <span className="numero">{d.getDate()}</span>
              {estado === 'passado' && bateuMeta && <span className="ponto" title="Meta de água batida" />}
            </div>
          );
        })}
      </div>

      <div className="dupla">
        <section className="card agua" aria-labelledby="titulo-agua">
          <div className="cabecalho-card">
            <h2 id="titulo-agua">Água</h2>
            <button className="botao-desfazer" onClick={desfazer} disabled={registros.length === 0} aria-label="Desfazer último registro">
              <IconeDesfazer />
            </button>
          </div>
          <div className="agua-corpo">
            <svg width="44" height="60" viewBox="0 0 80 108" role="img" aria-label={`Copo ${porcentagem}% cheio`}>
              <defs>
                <clipPath id="copo"><path d="M6 4h68l-8 96a6 6 0 0 1-6 5H20a6 6 0 0 1-6-5z" /></clipPath>
              </defs>
              <path d="M6 4h68l-8 96a6 6 0 0 1-6 5H20a6 6 0 0 1-6-5z" fill="#FFFFFF" opacity="0.7" />
              <rect x="0" y={105 - alturaAgua} width="80" height={alturaAgua} fill="#7ADDF2" clipPath="url(#copo)" />
              <path d="M6 4h68l-8 96a6 6 0 0 1-6 5H20a6 6 0 0 1-6-5z" fill="none" stroke="#22304A" strokeWidth="4" strokeLinejoin="round" />
            </svg>
            <div>
              <div className="agua-litros">{formatarLitros(totalAgua)}</div>
              <div className="agua-meta">de {formatarLitros(meta)} · {porcentagem}%</div>
            </div>
          </div>
          <div className="botoes-agua">
            {dados.ajustes.botoesAgua.filter((ml) => ml > 0).map((ml, i, lista) => (
              <button
                key={i}
                className={`botao-agua${i === lista.length - 1 ? ' forte' : ''}`}
                aria-label={`Registrar ${ml} ml de água`}
                onClick={() => beber(ml)}
              >
                +{ml}
              </button>
            ))}
          </div>
        </section>

        <section className="card remedios" aria-labelledby="titulo-remedios">
          <div className="cabecalho-card">
            <h2 id="titulo-remedios">Remédios</h2>
            <span className="etiqueta">{tomados.filter(Boolean).length}/{nomes.length}</span>
          </div>
          <div className="lista-remedios">
            {nomes.map((nome, i) => (
              <button key={i} className="remedio" aria-pressed={tomados[i]} onClick={() => alternarRemedio(i)}>
                <span className={`marcador${tomados[i] ? ' on' : ''}`}>{tomados[i] && <IconeCheck tamanho={12} />}</span>
                {nome}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="a-seguir">
        <span className="icone"><IconeRelogio /></span>
        <div>
          <small>A seguir</small>
          <strong>{proximo ? `${proximo.titulo} às ${proximo.inicio}` : 'Nada mais marcado para hoje'}</strong>
        </div>
      </div>

      <section className="card-branco" aria-labelledby="titulo-dia">
        <div className="cabecalho-card">
          <h2 id="titulo-dia" style={{ fontSize: 15 }}>Seu dia</h2>
          {tarefas.length > 0 && <span className="texto-suave">{feitas} de {tarefas.length} tarefas feitas</span>}
        </div>
        <LinhaDoTempo itens={itensHoje} agoraMin={agoraMin} />
      </section>
    </main>
  );
}
