'use client';

import { useEffect, useState } from 'react';
import {
  abertoComoApp, desligarNotificacoes, enviarTeste, ligarNotificacoes, notificacoesLigadas, suportaNotificacoes,
} from '@/lib/notificacoes';
import { usePlanner } from '@/lib/store';
import { IconeSino } from './Icones';

type Estado = 'carregando' | 'sem-suporte' | 'fora-do-app' | 'bloqueadas' | 'desligadas' | 'ligadas';

function lerEstado(): Estado {
  if (!suportaNotificacoes()) return abertoComoApp() ? 'sem-suporte' : 'fora-do-app';
  if (Notification.permission === 'denied') return 'bloqueadas';
  return notificacoesLigadas() ? 'ligadas' : 'desligadas';
}

export default function SecaoNotificacoes() {
  const { dados } = usePlanner();
  const [estado, setEstado] = useState<Estado>('carregando');
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só dá para saber no aparelho
    setEstado(lerEstado());
  }, []);

  const executar = async (acao: () => Promise<void>, ok: string) => {
    setOcupado(true);
    setMensagem('');
    try {
      await acao();
      setMensagem(ok);
    } catch (e) {
      const texto = (e as Error).message;
      setMensagem(texto === 'permissao' ? 'Você não permitiu as notificações.' : `Não deu certo: ${texto}`);
    } finally {
      setEstado(lerEstado());
      setOcupado(false);
    }
  };

  const textos: Record<Estado, string> = {
    carregando: '',
    'fora-do-app': 'Para receber notificações no iPhone, abra o Planner pelo ícone da tela de início.',
    'sem-suporte': 'Este aparelho não aceita notificações de apps da web.',
    bloqueadas: 'As notificações estão bloqueadas. Libere em Ajustes do iPhone → Notificações → Planner.',
    desligadas: 'Receba os alertas das tarefas e eventos e os lembretes de água e remédios, mesmo com o app fechado.',
    ligadas: 'Ligadas neste aparelho. Os avisos dos próximos 14 dias são atualizados sempre que você abre o app.',
  };

  return (
    <section className="card-branco">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <IconeSino tamanho={18} espessura={2.2} />
          <h2 style={{ fontSize: 15 }}>Notificações</h2>
        </div>
        {(estado === 'ligadas' || estado === 'desligadas') && (
          <button
            role="switch"
            aria-checked={estado === 'ligadas'}
            aria-label="Notificações"
            className={`interruptor${estado === 'ligadas' ? ' on' : ''}`}
            disabled={ocupado}
            onClick={() =>
              estado === 'ligadas'
                ? executar(desligarNotificacoes, 'Notificações desligadas.')
                : executar(() => ligarNotificacoes(dados), 'Pronto! Notificações ligadas.')
            }
          >
            <span />
          </button>
        )}
      </div>
      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>{textos[estado]}</p>
      {estado === 'ligadas' && (
        <button
          className="acao"
          style={{ background: 'var(--lirio)', alignSelf: 'flex-start', height: 44 }}
          disabled={ocupado}
          onClick={() => executar(enviarTeste, 'Teste enviado. Deve chegar em alguns segundos.')}
        >
          Enviar notificação de teste
        </button>
      )}
      {mensagem && <p className="texto-suave" style={{ margin: 0, color: 'var(--tinta)' }} aria-live="polite">{mensagem}</p>}
    </section>
  );
}
