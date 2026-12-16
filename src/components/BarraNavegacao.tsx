'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { novoId, usePlanner } from '@/lib/store';
import GavetaGasto from './GavetaGasto';
import {
  IconeCaixa, IconeCalendario, IconeCarteira, IconeCartao, IconeCasa, IconeCheck, IconeGrafico, IconeLapis, IconeMais, IconePessoa, IconePizza,
} from './Icones';

const ITENS = [
  { href: '/', rotulo: 'Hoje', Icone: IconeCasa },
  { href: '/caixa', rotulo: 'Caixa', Icone: IconeCaixa },
  null, // espaço do botão +
  { href: '/historico', rotulo: 'Histórico', Icone: IconeGrafico },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: IconePessoa },
];

// Barra do modo Finanças
const ITENS_FINANCAS = [
  { href: '/financas', rotulo: 'Mês', Icone: IconeCalendario },
  { href: '/financas/futuro', rotulo: 'Futuro', Icone: IconeGrafico },
  null,
  { href: '/financas/cartao', rotulo: 'Cartão', Icone: IconeCartao },
  { href: '/financas/categorias', rotulo: 'Categorias', Icone: IconePizza },
];

// Telas com botão fixo embaixo: a barra some para dar lugar a ele.
const SEM_BARRA = ['/novo', '/ajustes/lembrete', '/triagem'];

export default function BarraNavegacao() {
  const caminho = usePathname();
  const router = useRouter();
  const { dados, atualizar, diaEscolhido } = usePlanner();
  const [gaveta, setGaveta] = useState<'fechada' | 'escolha' | 'anotar' | 'gasto'>('fechada');
  const [texto, setTexto] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [gastoAnotado, setGastoAnotado] = useState(false);
  const relogioAviso = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (SEM_BARRA.some((c) => caminho.startsWith(c))) return null;

  const emFinancas = caminho.startsWith('/financas');
  const itens = emFinancas ? ITENS_FINANCAS : ITENS;

  const avisarGasto = () => {
    setGastoAnotado(true);
    clearTimeout(relogioAviso.current);
    relogioAviso.current = setTimeout(() => setGastoAnotado(false), 2200);
  };

  const fechar = () => {
    setGaveta('fechada');
    setTexto('');
    setEnviado(false);
  };

  const criar = (tipo: 'tarefa' | 'evento') => {
    fechar();
    // Na tela Hoje, a tarefa nova já vem com o dia que está escolhido na semana
    const dia = caminho === '/' && diaEscolhido ? `&dia=${diaEscolhido}` : '';
    router.push(`/novo?tipo=${tipo}${dia}&n=${Date.now()}`);
  };

  const jogarNaCaixa = () => {
    const t = texto.trim();
    if (!t) return;
    atualizar((d) => ({
      ...d,
      caixa: [...d.caixa, { id: novoId(), texto: t, criada: new Date().toISOString(), esforco: null, importancia: null }],
    }));
    setTexto('');
    setEnviado(true);
  };

  return (
    <>
      <nav className="nav" aria-label="Navegação principal">
        <div className="nav-dentro">
          {itens.map((item) =>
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
              <button
                key="mais"
                className="nav-mais"
                style={emFinancas ? { background: 'var(--lagoa)' } : undefined}
                aria-label={emFinancas ? 'Anotar gasto' : 'Criar ou anotar'}
                onClick={() => setGaveta(emFinancas ? 'gasto' : 'escolha')}
              >
                <IconeMais />
              </button>
            ),
          )}
        </div>
      </nav>

      {gaveta === 'gasto' && <GavetaGasto onFechar={fechar} onSalvo={avisarGasto} />}
      {gastoAnotado && <div className="aviso-flutuante" role="status">Gasto anotado</div>}

      {(gaveta === 'escolha' || gaveta === 'anotar') && (
        <div className="fundo-escuro" role="dialog" aria-modal="true" aria-labelledby="titulo-gaveta">
          <button className="fechar-area" aria-label="Fechar" onClick={fechar} />
          <div className="gaveta">
            <span className="alca" />

            {gaveta === 'escolha' ? (
              <>
                <h2 id="titulo-gaveta">O que você quer criar?</h2>
                <button className="opcao opcao-linha" style={{ background: 'var(--aqua)' }} onClick={() => setGaveta('anotar')}>
                  <span className="bola"><IconeLapis tamanho={22} espessura={2.2} /></span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong>Anotar rápido</strong>
                    <span>Jogue na caixa de entrada para ver depois</span>
                  </span>
                </button>
                <button className="opcao opcao-linha" style={{ background: 'var(--menta)' }} onClick={() => setGaveta('gasto')}>
                  <span className="bola"><IconeCarteira tamanho={22} /></span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <strong>Anotar gasto</strong>
                    <span>Valor, categoria e se já pagou</span>
                  </span>
                </button>
                <div className="duas-colunas">
                  <button className="opcao" style={{ background: 'var(--lotus)', gap: 4 }} onClick={() => criar('tarefa')}>
                    <strong style={{ fontSize: 16 }}>Tarefa</strong>
                    <span>Com dia e horário</span>
                  </button>
                  <button className="opcao" style={{ background: 'var(--lirio)', gap: 4 }} onClick={() => criar('evento')}>
                    <strong style={{ fontSize: 16 }}>Evento</strong>
                    <span>Horário marcado</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="cabecalho-card">
                  <h2 id="titulo-gaveta">O que está na sua cabeça?</h2>
                  <span className="etiqueta" style={{ background: 'var(--aqua)' }}>{dados.caixa.filter((a) => !a.feita).length} na caixa</span>
                </div>
                <textarea
                  className="entrada"
                  rows={4}
                  autoFocus
                  aria-label="Anotação"
                  placeholder="Tarefa, ideia, preocupação... do jeito que vier"
                  value={texto}
                  onChange={(e) => {
                    setTexto(e.target.value);
                    setEnviado(false);
                  }}
                />
                {enviado && (
                  <div className="aviso-ok">
                    <IconeCheck tamanho={14} espessura={3} /> Foi para a caixa. Pode anotar a próxima.
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="acao"
                    style={{ height: 52, padding: '0 16px', borderRadius: 16, background: 'var(--cinza)', fontSize: 15 }}
                    onClick={() => {
                      fechar();
                      router.push('/caixa');
                    }}
                  >
                    Ver caixa
                  </button>
                  <button className="botao-principal" style={{ flex: 1 }} disabled={!texto.trim()} onClick={jogarNaCaixa}>
                    Jogar na caixa
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
