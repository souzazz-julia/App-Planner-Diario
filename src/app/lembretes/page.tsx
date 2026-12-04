'use client';

import { deIso, isoDia, paraHora, paraMinutos } from '@/lib/datas';
import { tituloLembrete } from '@/lib/lembretes';
import { itensDoDia } from '@/lib/ocorrencias';
import { useAgora, usePlanner } from '@/lib/store';

const ROTULO: Record<number, string> = { 0: 'na hora', 5: '5 min antes', 15: '15 min antes', 60: '1h antes', 1440: '1 dia antes' };

export default function Lembretes() {
  const { dados, pronto } = usePlanner();
  const agora = useAgora(60000);

  if (!pronto || !agora) return <main className="carregando" />;

  // Cada alerta vira um horário exato; mostra os das próximas 48h
  const agoraMs = agora.getTime();
  const limite = agoraMs + 48 * 3600 * 1000;
  // Itens de hoje até 3 dias pra frente (inclui os que se repetem; alerta "1 dia antes" cai no dia anterior)
  const ocorrencias = [0, 1, 2, 3].flatMap((soma) =>
    itensDoDia(dados.itens, isoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + soma))),
  );
  const proximos = ocorrencias
    .flatMap((it) =>
      it.alertas.map((min) => {
        const inicio = deIso(it.dia);
        inicio.setMinutes(paraMinutos(it.inicio) - min);
        return { it, min, quando: inicio };
      }),
    )
    .filter((a) => a.quando.getTime() >= agoraMs && a.quando.getTime() <= limite && !(a.it.tipo === 'tarefa' && a.it.feita))
    .map(({ it, min, quando }) => ({
      chave: `${it.id}-${it.dia}-${min}`,
      quando,
      titulo: it.titulo,
      detalhe: `${ROTULO[min] ?? `${min} min antes`} (começa ${it.inicio})`,
      cor: it.cor,
    }));

  // Lembretes fixos de água e remédios (de hoje, amanhã e depois)
  const fixos = [0, 1, 2].flatMap((soma) => {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + soma);
    return dados.lembretes
      .filter((l) => l.ativo && l.dias.includes(dia.getDay()))
      .map((l) => {
        const quando = new Date(dia);
        quando.setMinutes(paraMinutos(l.horario));
        return {
          chave: `${l.id}-${isoDia(dia)}`,
          quando,
          titulo: tituloLembrete(l, dados.ajustes.remedios),
          detalhe: l.tipo === 'agua' ? 'água' : 'remédio',
          cor: l.tipo === 'agua' ? '#B8E8EE' : '#F2C7DB',
        };
      });
  });

  const lista = [...proximos, ...fixos]
    .filter((a) => a.quando.getTime() >= agoraMs && a.quando.getTime() <= limite)
    .sort((a, b) => a.quando.getTime() - b.quando.getTime());

  const hoje = isoDia(agora);
  const amanha = isoDia(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1));
  const quandoTexto = (d: Date) => (isoDia(d) === hoje ? 'hoje' : isoDia(d) === amanha ? 'amanhã' : 'depois de amanhã');

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Lembretes</h1>
      </div>

      <p className="texto-suave" style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>
        Aqui aparecem os alertas das tarefas e eventos e os lembretes de água e remédios. Para criar lembretes de água e remédios, vá em Ajustes. Para receber esses avisos no celular, ligue as notificações em Ajustes.
      </p>

      <section className="card-branco">
        <h2 style={{ fontSize: 15 }}>Próximas 48 horas</h2>
        {lista.length === 0 ? (
          <p className="vazio">Nenhum alerta marcado.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {lista.map((a) => (
              <div key={a.chave} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', borderRadius: 14, background: a.cor }}>
                <strong style={{ fontSize: 15, minWidth: 48 }}>{paraHora(a.quando.getHours() * 60 + a.quando.getMinutes())}</strong>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 14, fontWeight: 800 }}>{a.titulo}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>
                    {quandoTexto(a.quando)} · {a.detalhe}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
