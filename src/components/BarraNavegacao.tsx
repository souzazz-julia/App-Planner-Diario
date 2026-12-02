'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconeCalendario, IconeCasa, IconeCheckCirculo, IconeGrafico, IconeMais, IconePessoa, IconeSino } from './Icones';

const ITENS = [
  { href: '/', rotulo: 'Hoje', Icone: IconeCasa },
  { href: '/historico', rotulo: 'Histórico', Icone: IconeGrafico },
  null, // espaço do botão +
  { href: '/lembretes', rotulo: 'Lembretes', Icone: IconeSino },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: IconePessoa },
];

export default function BarraNavegacao() {
  const caminho = usePathname();
  const router = useRouter();
  const [escolhendo, setEscolhendo] = useState(false);

  // No formulário de criar, a barra some pra dar lugar ao botão Salvar.
  if (caminho.startsWith('/novo') || caminho.startsWith('/ajustes/lembrete')) return null;

  const criar = (tipo: 'tarefa' | 'evento') => {
    setEscolhendo(false);
    router.push(`/novo?tipo=${tipo}&n=${Date.now()}`);
  };

  return (
    <>
      <nav className="nav" aria-label="Navegação principal">
        <div className="nav-dentro">
          {ITENS.map((item) =>
            item ? (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item${caminho === item.href ? ' ativo' : ''}`}
                aria-current={caminho === item.href ? 'page' : undefined}
              >
                <item.Icone />
                {item.rotulo}
              </Link>
            ) : (
              <button key="mais" className="nav-mais" aria-label="Criar tarefa ou evento" onClick={() => setEscolhendo(true)}>
                <IconeMais />
              </button>
            ),
          )}
        </div>
      </nav>

      {escolhendo && (
        <div className="fundo-escuro" role="dialog" aria-modal="true" aria-labelledby="titulo-escolha">
          <button className="fechar-area" aria-label="Fechar" onClick={() => setEscolhendo(false)} />
          <div className="gaveta">
            <span className="alca" />
            <h2 id="titulo-escolha">O que você quer criar?</h2>
            <div className="duas-colunas">
              <button className="opcao" style={{ background: 'var(--lotus)' }} onClick={() => criar('tarefa')}>
                <span className="bola"><IconeCheckCirculo /></span>
                <strong>Tarefa</strong>
                <span>Algo pra fazer e marcar como feito</span>
              </button>
              <button className="opcao" style={{ background: 'var(--lirio)' }} onClick={() => criar('evento')}>
                <span className="bola"><IconeCalendario tamanho={22} espessura={2.2} /></span>
                <strong>Evento</strong>
                <span>Algo com horário marcado</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
