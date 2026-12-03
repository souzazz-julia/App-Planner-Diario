import type { Anotacao, Esforco, Importancia } from './store';

export type Quadrante = 'triar' | 'faz' | 'semana' | 'lote' | 'quebrar' | 'repensar';

/** Para onde a anotação vai, a partir das duas respostas da triagem. */
export function quadrante(esforco: Esforco | null, importancia: Importancia | null): Quadrante {
  if (!esforco || !importancia) return 'triar';
  const importa = importancia === 'importa';
  if (esforco === 'rapidinha') return importa ? 'faz' : 'lote';
  if (esforco === 'media') return importa ? 'semana' : 'lote';
  return importa ? 'quebrar' : 'repensar';
}

export const GRUPOS: { q: Quadrante; titulo: string; dica: string; cor: string }[] = [
  { q: 'triar', titulo: 'Para triar', dica: 'ainda sem decisão', cor: '#FFFFFF' },
  { q: 'faz', titulo: 'Faz logo', dica: 'rapidinha e importa', cor: '#BFE8C8' },
  { q: 'semana', titulo: 'Agendar na semana', dica: 'média e importa', cor: '#F2C7DB' },
  { q: 'lote', titulo: 'Lote de rapidinhas', dica: 'rápida e tanto faz', cor: '#B8E8EE' },
  { q: 'quebrar', titulo: 'Quebrar em passos', dica: 'pesada e importa', cor: '#CBB7F5' },
  { q: 'repensar', titulo: 'Repensar', dica: 'pesada e tanto faz', cor: '#F3F0F8' },
];

export const ESFORCOS: { valor: Esforco; rotulo: string; sub: string }[] = [
  { valor: 'rapidinha', rotulo: 'Rapidinha', sub: 'até 5 min' },
  { valor: 'media', rotulo: 'Média', sub: 'até 1h' },
  { valor: 'pesada', rotulo: 'Pesada', sub: 'mais que isso' },
];

export const IMPORTANCIAS: { valor: Importancia; rotulo: string }[] = [
  { valor: 'importa', rotulo: 'Importa' },
  { valor: 'tanto', rotulo: 'Tanto faz' },
];

export function grupoDe(a: Anotacao) {
  const q = quadrante(a.esforco, a.importancia);
  return GRUPOS.find((g) => g.q === q)!;
}

/** "hoje", "ontem", "há 3 dias", "há 2 semanas" */
export function haQuanto(iso: string, agora: Date): string {
  const d = new Date(iso);
  const inicio = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dias = Math.round((inicio(agora) - inicio(d)) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  const semanas = Math.floor(dias / 7);
  return semanas === 1 ? 'há 1 semana' : `há ${semanas} semanas`;
}
