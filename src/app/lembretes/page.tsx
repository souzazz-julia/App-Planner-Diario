'use client';

import { deIso, isoDia, paraHora, paraMinutos } from '@/lib/datas';
import { useAgora, usePlanner } from '@/lib/store';

const ROTULO: Record<number, string> = { 0: 'na hora', 5: '5 min antes', 15: '15 min antes', 60: '1h antes', 1440: '1 dia antes' };

export default function Lembretes() {
  const { dados, pronto } = usePlanner();
  const agora = useAgora(60000);

  if (!pronto || !agora) return <main className="carregando" />;

  // Cada alerta vira um horário exato; mostra os das próximas 48h
  const agoraMs = agora.getTime();
  const limite = agoraMs + 48 * 3600 * 1000;
  const proximos = dados.itens
    .flatMap((it) =>
      it.alertas.map((min) => {
        const inicio = deIso(it.dia);
        inicio.setMinutes(paraMinutos(it.inicio) - min);
        return { it, min, quando: inicio };
      }),
    )
    .filter((a) => a.quando.getTime() >= agoraMs && a.quando.getTime() <= limite && !(a.it.tipo === 'tarefa' && a.it.feita))
    .sort((a, b) => a.quando.getTime() - b.quando.getTime());

  const hoje = isoDia(agora);

  return (
    <main className="tela">
      <div className="linha-topo">
        <h1 className="titulo-tela">Lembretes</h1>
      </div>

      <p className="texto-suave" style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>
        Por enquanto os alertas ficam listados aqui. As notificações no celular chegam na próxima versão.
      </p>

      <section className="card-branco">
        <h2 style={{ fontSize: 15 }}>Próximas 48 horas</h2>
        {proximos.length === 0 ? (
          <p className="vazio">Nenhum alerta marcado.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {proximos.map(({ it, min, quando }) => (
              <div key={`${it.id}-${min}`} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', borderRadius: 14, background: it.cor }}>
                <strong style={{ fontSize: 15, minWidth: 48 }}>{paraHora(quando.getHours() * 60 + quando.getMinutes())}</strong>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 14, fontWeight: 800 }}>{it.titulo}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>
                    {isoDia(quando) === hoje ? 'hoje' : 'amanhã'} · {ROTULO[min] ?? `${min} min antes`} (começa {it.inicio})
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
