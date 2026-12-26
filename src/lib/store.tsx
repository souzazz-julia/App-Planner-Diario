'use client';

// "Caderno" do app: guarda tudo no próprio aparelho (localStorage).
// Na próxima versão, isso vai para o Supabase para sincronizar celular e PC.

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Tipo = 'tarefa' | 'evento';

export interface Item {
  id: string;
  tipo: Tipo;
  titulo: string;
  dia: string; // "2026-12-01"
  inicio: string; // "20:00"
  fim: string; // "21:00"
  cor: string;
  alertas: number[]; // minutos antes: 0 = na hora
  prazo: string | null; // só tarefas
  notas: string;
  feita: boolean; // só tarefas (as que não se repetem)
  repetir?: number[] | null; // dias da semana em que se repete (0 = domingo); vazio/null = não repete
  feitasEm?: string[]; // tarefas que se repetem: dias em que foi feita
  excecoes?: string[]; // dias em que essa repetição foi apagada
}

export interface Lembrete {
  id: string;
  tipo: 'agua' | 'remedio';
  remedio: number; // posição do remédio na lista dos Ajustes (só para tipo "remedio")
  horario: string; // "08:00"
  dias: number[]; // 0 = domingo ... 6 = sábado
  ativo: boolean;
}

export type Esforco = 'rapidinha' | 'media' | 'pesada';
export type Importancia = 'importa' | 'tanto';

export interface Anotacao {
  id: string;
  texto: string;
  criada: string; // data e hora em ISO
  esforco: Esforco | null; // null = ainda não triada
  importancia: Importancia | null;
  feita?: string; // data e hora em ISO de quando foi concluída
}

export interface ItemCompra {
  id: string;
  texto: string;
  qtd: string; // livre: "2", "1 kg"... vazio = sem quantidade
  local: string; // Mercado, Farmácia...
  feito: boolean; // já está no carrinho
}

export type TipoMidia = 'filme' | 'serie';
export type StatusMidia = 'quero' | 'vendo' | 'vi';

export interface Midia {
  id: string;
  titulo: string;
  tipo: TipoMidia;
  onde: string; // Netflix, cinema... vazio = não sei ainda
  obs: string;
  status: StatusMidia;
  nota: number; // 0 = sem nota; 1 a 5 corações
}

export type CustoPasseio = '' | 'gratis' | '$' | '$$' | '$$$';

export interface Passeio {
  id: string;
  titulo: string;
  lugar: string; // bairro, cidade... vazio = não sei ainda
  custo: CustoPasseio; // vazio = não sei ainda
  obs: string;
  feito: boolean;
}

export type TipoLancamento = 'saida' | 'entrada';
export type RepeticaoLancamento = { tipo: 'mensal' } | { tipo: 'parcelas'; total: number };

/** Mudança só de um mês de quem se repete (outro dia, outro nome, outro valor) ou o mês apagado. */
export interface ExcecaoLancamento {
  descricao?: string;
  valor?: number;
  categoria?: string;
  dia?: string; // dia inteiro ("2026-12-09"), dentro do próprio mês
  removido?: boolean;
}

export interface Lancamento {
  id: string;
  tipo: TipoLancamento;
  descricao: string;
  valor: number; // em centavos (R$ 42,90 = 4290)
  dia: string; // "2026-12-16": dia do gasto (ou do vencimento, no caso de contas)
  categoria: string;
  pago: boolean; // saída: já paguei; entrada: já recebi (só para quem não se repete)
  cartao?: boolean; // compra no cartão: entra na fatura, não na lista do mês
  transferencia?: boolean; // passou entre contas da própria pessoa: mexe no saldo, mas não é gasto nem entra nas categorias
  repete?: RepeticaoLancamento | null; // todo mês ou parcelado (o valor é o de cada parcela)
  pagosEm?: string[]; // quem se repete: meses ("2026-12") em que já foi pago
  excecoes?: Record<string, ExcecaoLancamento>; // quem se repete: mudanças de um mês só, pelo mês ("2026-12")
  aPartirDe?: Record<string, ExcecaoLancamento>; // quem se repete: mudanças deste mês em diante, pelo mês em que começam
  fim?: string; // quem se repete: último mês em que aparece ("2026-12")
}

export interface Financas {
  lancamentos: Lancamento[];
  cartao: { fechamento: number; vencimento: number }; // dias do mês
  faturasPagas: string[]; // meses de vencimento ("2026-12") cuja fatura já foi paga
  aberturas: Record<string, number>; // saldo com que o mês começou, corrigido à mão (centavos); sem isso, vem do mês anterior
}

export interface Dados {
  ajustes: {
    nome: string;
    metaAgua: number; // ml
    botoesAgua: number[]; // quantidades (ml) dos botões da tela Hoje
    remedios: string[];
  };
  agua: Record<string, number[]>; // dia -> registros em ml
  remedios: Record<string, boolean[]>; // dia -> tomou cada remédio?
  itens: Item[];
  lembretes: Lembrete[];
  caixa: Anotacao[];
  compras: ItemCompra[];
  midias: Midia[];
  passeios: Passeio[];
  financas: Financas;
}

const CHAVE = 'planner-diario:v1';

const INICIAL: Dados = {
  ajustes: { nome: '', metaAgua: 2000, botoesAgua: [200, 500], remedios: ['Remédio 1', 'Remédio 2', 'Remédio 3', 'Remédio 4'] },
  agua: {},
  remedios: {},
  itens: [],
  lembretes: [],
  caixa: [],
  compras: [],
  midias: [],
  passeios: [],
  financas: { lancamentos: [], cartao: { fechamento: 18, vencimento: 25 }, faturasPagas: [], aberturas: {} },
};

function carregar(): Dados {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (!salvo) return INICIAL;
    const d = JSON.parse(salvo) as Partial<Dados>;
    return {
      ajustes: { ...INICIAL.ajustes, ...d.ajustes },
      agua: d.agua ?? {},
      remedios: d.remedios ?? {},
      itens: d.itens ?? [],
      lembretes: d.lembretes ?? [],
      caixa: d.caixa ?? [],
      compras: d.compras ?? [],
      midias: d.midias ?? [],
      passeios: d.passeios ?? [],
      financas: {
        lancamentos: d.financas?.lancamentos ?? [],
        cartao: { ...INICIAL.financas.cartao, ...d.financas?.cartao },
        faturasPagas: d.financas?.faturasPagas ?? [],
        aberturas: d.financas?.aberturas ?? {},
      },
    };
  } catch {
    return INICIAL;
  }
}

interface Contexto {
  dados: Dados;
  pronto: boolean;
  atualizar: (mudar: (d: Dados) => Dados) => void;
  /** Dia escolhido na semana da tela Hoje (null = hoje). Não fica salvo: ao reabrir o app, volta para hoje. */
  diaEscolhido: string | null;
  escolherDia: (iso: string | null) => void;
  /** Mês escolhido nas telas de Finanças ("2026-12"; null = mês atual). Também não fica salvo. */
  mesFinancas: string | null;
  escolherMes: (mes: string | null) => void;
}

const PlannerContext = createContext<Contexto | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<Dados>(INICIAL);
  const [pronto, setPronto] = useState(false);
  const [diaEscolhido, escolherDia] = useState<string | null>(null);
  const [mesFinancas, escolherMes] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega o que ficou salvo no aparelho
    setDados(carregar());
    setPronto(true);
  }, []);

  const atualizar = useCallback((mudar: (d: Dados) => Dados) => {
    setDados((atual) => {
      const novo = mudar(atual);
      try {
        localStorage.setItem(CHAVE, JSON.stringify(novo));
      } catch {
        // sem espaço ou modo privado: segue sem salvar
      }
      return novo;
    });
  }, []);

  return (
    <PlannerContext.Provider value={{ dados, pronto, atualizar, diaEscolhido, escolherDia, mesFinancas, escolherMes }}>
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner(): Contexto {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner precisa estar dentro do PlannerProvider');
  return ctx;
}

/** Relógio que atualiza sozinho (padrão: a cada 30 segundos). */
// Começa vazio e só lê o relógio no aparelho (nunca no servidor).
export function useAgora(intervaloMs = 30000): Date | null {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o relógio assim que abre
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), intervaloMs);
    return () => clearInterval(t);
  }, [intervaloMs]);
  return agora;
}

export function novoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
