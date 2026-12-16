'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import LinhaDoTempo from '@/components/LinhaDoTempo';
import MinhasListas from '@/components/MinhasListas';
import { IconeCarteira, IconeCeu, IconeCheck, IconeDesfazer, IconeRelogio, IconeSino } from '@/components/Icones';
import {
  DIAS_CURTOS, MESES, dataCurta, dataPorExtenso, deIso, diasDaSemana, ehDia, formatarLitros, isoDia, paraMinutos, saudacao,
} from '@/lib/datas';
import { itensDoDia, repete } from '@/lib/ocorrencias';
import { useAgora, usePlanner } from '@/lib/store';

export default function Hoje() {
  const { dados, pronto, atualizar, diaEscolhido, escolherDia: setDiaEscolhido } = usePlanner();
  const agora = useAgora();
  // Arrastar o dedo na semana: de onde começou e para que lado a semana nova entra
  const toque = useRef<{ x: number; y: number } | null>(null);
  const arrastou = useRef(false);
  const [entrada, setEntrada] = useState<'da-direita' | 'da-esquerda' | ''>('');

  if (!pronto || !agora) return <main className="carregando" />;

  const hoje = isoDia(agora);
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const meta = dados.ajustes.metaAgua;
  const nome = dados.ajustes.nome.trim();

  // Dia escolhido (água e remédios seguem o dia escolhido na semana)
  const diaVisto = diaEscolhido ?? hoje;
  const diaFuturo = diaVisto > hoje;

  // Água
  const registros = dados.agua[diaVisto] ?? [];
  const totalAgua = registros.reduce((s, v) => s + v, 0);
  const porcentagem = Math.round((totalAgua / meta) * 100);
  const nivel = Math.min(totalAgua / meta, 1);
  const beber = (ml: number) =>
    atualizar((d) => ({ ...d, agua: { ...d.agua, [diaVisto]: [...(d.agua[diaVisto] ?? []), ml] } }));
  const desfazer = () =>
    atualizar((d) => ({ ...d, agua: { ...d.agua, [diaVisto]: (d.agua[diaVisto] ?? []).slice(0, -1) } }));

  // Remédios
  const nomes = dados.ajustes.remedios;
  const tomados = nomes.map((_, i) => dados.remedios[diaVisto]?.[i] ?? false);
  const alternarRemedio = (i: number) =>
    atualizar((d) => {
      const lista = nomes.map((_, j) => d.remedios[diaVisto]?.[j] ?? false);
      lista[i] = !lista[i];
      return { ...d, remedios: { ...d.remedios, [diaVisto]: lista } };
    });

  // Semana do dia escolhido
  const dataVista = deIso(diaVisto);
  const semana = diasDaSemana(dataVista);
  const vendoHoje = diaVisto === hoje;
  const mudarDia = (dias: number) => {
    const iso = isoDia(new Date(dataVista.getFullYear(), dataVista.getMonth(), dataVista.getDate() + dias));
    setDiaEscolhido(iso === hoje ? null : iso);
  };
  const trocarSemana = (lado: 1 | -1) => {
    setEntrada(lado === 1 ? 'da-direita' : 'da-esquerda');
    mudarDia(7 * lado);
  };
  const inicioSemana = (pointer: React.PointerEvent) => {
    toque.current = { x: pointer.clientX, y: pointer.clientY };
    arrastou.current = false;
  };
  const fimSemana = (pointer: React.PointerEvent) => {
    const ini = toque.current;
    toque.current = null;
    if (!ini) return;
    const dx = pointer.clientX - ini.x;
    const dy = pointer.clientY - ini.y;
    // Só conta como arrastar se foi bem mais para o lado do que para cima/baixo
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    arrastou.current = true;
    trocarSemana(dx < 0 ? 1 : -1);
  };
  const semanaAtual = diasDaSemana(agora).some((d) => isoDia(d) === diaVisto);
  const [primeiro, ultimo] = [semana[0], semana[6]];
  const rotuloSemana =
    primeiro.getMonth() === ultimo.getMonth()
      ? `${primeiro.getDate()} a ${ultimo.getDate()} de ${MESES[ultimo.getMonth()]}`
      : `${primeiro.getDate()} de ${MESES[primeiro.getMonth()].slice(0, 3)} a ${ultimo.getDate()} de ${MESES[ultimo.getMonth()].slice(0, 3)}`;
  const amanha = isoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1));
  const ontem = isoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1));
  const tituloDia = vendoHoje
    ? 'Seu dia'
    : diaVisto === amanha
      ? 'Amanhã'
      : diaVisto === ontem
        ? 'Ontem'
        : dataCurta(dataVista);
  const itensDia = itensDoDia(dados.itens, diaVisto);
  const tarefasDia = itensDia.filter((it) => it.tipo === 'tarefa');
  const feitasDia = tarefasDia.filter((it) => it.feita).length;
  // Dias passados: tudo já aconteceu. Dias futuros: nada aconteceu ainda.
  const minutoReferencia = vendoHoje ? agoraMin : diaVisto < hoje ? 1440 : -1;

  // Itens de hoje e o próximo
  const itensHoje = itensDoDia(dados.itens, hoje);
  const proximo = [...itensHoje]
    .filter((it) => paraMinutos(it.inicio) > agoraMin && !(it.tipo === 'tarefa' && it.feita))
    .sort((a, b) => paraMinutos(a.inicio) - paraMinutos(b.inicio))[0];

  // Copo: área interna vai de y=4 a y=105 (101 de altura)
  const alturaAgua = Math.round(101 * nivel);

  return (
    <main className="tela">
      <div className="linha-topo">
        <span className="data-topo">{dataPorExtenso(dataVista)}</span>
        <div className="grupo-topo">
          <Link href="/lembretes" className="botao-icone" style={{ background: 'var(--lotus)' }} aria-label="Lembretes">
            <IconeSino />
          </Link>
          <Link href="/financas" className="botao-modo" style={{ background: 'var(--menta)' }}>
            <IconeCarteira tamanho={20} />
            Finanças
          </Link>
        </div>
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

      {!semanaAtual && (
        <div className="faixa-semana">
          <span>Semana de {rotuloSemana}</span>
          <button className="ficha botao-hoje" onClick={() => { setEntrada(diaVisto < hoje ? 'da-direita' : 'da-esquerda'); setDiaEscolhido(null); }}>
            Voltar para hoje
          </button>
        </div>
      )}

      <div
        key={isoDia(semana[0])}
        className={`semana ${entrada}`}
        aria-label="Semana. Arraste para o lado para ver outras semanas"
        onPointerDown={inicioSemana}
        onPointerUp={fimSemana}
        onPointerCancel={() => { toque.current = null; }}
        onClickCapture={(e) => {
          // depois de arrastar com o mouse, não abre o dia onde o arraste terminou
          if (arrastou.current) {
            e.stopPropagation();
            arrastou.current = false;
          }
        }}
      >
        {semana.map((d, i) => {
          const iso = isoDia(d);
          const estado = iso < hoje ? 'passado' : iso === hoje ? 'hoje' : 'futuro';
          const bateuMeta = (dados.agua[iso] ?? []).reduce((s, v) => s + v, 0) >= meta;
          // Eventos que se repetem (trabalho, faculdade) não ganham bolinha, senão ela aparece todo dia
          const temEvento = dados.itens.some((it) => it.tipo === 'evento' && !repete(it) && it.dia === iso);
          const escolhido = iso === diaVisto;
          return (
            <button
              key={iso}
              className={`dia ${estado}${escolhido ? ' escolhido' : ''}`}
              aria-current={estado === 'hoje' ? 'date' : undefined}
              aria-pressed={escolhido}
              aria-label={`${dataPorExtenso(d)}${temEvento ? ', tem evento' : ''}`}
              onClick={() => setDiaEscolhido(iso === hoje ? null : iso)}
            >
              <span className="sigla">{DIAS_CURTOS[i]}</span>
              <span className="numero">{d.getDate()}</span>
              <span className="pontos">
                {temEvento && <span className="ponto marcado" />}
                {estado === 'passado' && bateuMeta && <span className="ponto" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="a-seguir">
        <span className="icone"><IconeRelogio /></span>
        <div>
          <small>A seguir</small>
          <strong>{proximo ? `${proximo.titulo} às ${proximo.inicio}` : 'Nada mais marcado para hoje'}</strong>
        </div>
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
                disabled={diaFuturo}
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
              <button key={i} className="remedio" aria-pressed={tomados[i]} disabled={diaFuturo} onClick={() => alternarRemedio(i)}>
                <span className={`marcador${tomados[i] ? ' on' : ''}`}>{tomados[i] && <IconeCheck tamanho={12} />}</span>
                {nome}
              </button>
            ))}
          </div>
        </section>
      </div>

      <MinhasListas />

      <section className="card-branco" aria-labelledby="titulo-dia">
        <div className="cabecalho-card">
          <div className="navegador-dia">
            <button className="seta-dia" aria-label="Dia anterior" onClick={() => mudarDia(-1)}>‹</button>
            <h2 id="titulo-dia">{tituloDia}</h2>
            <button className="seta-dia" aria-label="Próximo dia" onClick={() => mudarDia(1)}>›</button>
          </div>
          {!vendoHoje ? (
            <button className="ficha botao-hoje" onClick={() => setDiaEscolhido(null)}>Voltar para hoje</button>
          ) : (
            tarefasDia.length > 0 && <span className="texto-suave">{feitasDia} de {tarefasDia.length} feitas</span>
          )}
        </div>
        {!vendoHoje && tarefasDia.length > 0 && (
          <span className="texto-suave" style={{ marginTop: -6 }}>{feitasDia} de {tarefasDia.length} tarefas feitas</span>
        )}
        <LinhaDoTempo
          itens={itensDia}
          agoraMin={minutoReferencia}
          mostrarAgora={vendoHoje}
          textoVazio={vendoHoje ? undefined : 'Nada marcado para este dia. Toque no + para criar uma tarefa ou evento.'}
        />
      </section>
    </main>
  );
}
