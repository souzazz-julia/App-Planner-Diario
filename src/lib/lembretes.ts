import type { Lembrete } from './store';

export const SIGLAS_DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** "Todos os dias", "Seg a sex", "Fim de semana" ou a lista: "seg, qua, sex". */
export function resumoDias(dias: number[]): string {
  const d = [...dias].sort((a, b) => a - b);
  if (d.length === 7) return 'Todos os dias';
  if (d.length === 0) return 'Nenhum dia';
  if (d.join() === '1,2,3,4,5') return 'Seg a sex';
  if (d.join() === '0,6') return 'Fim de semana';
  return d.map((i) => NOMES_DIAS[i]).join(', ');
}

/** "Beber água" ou "Tomar Vitamina D". */
export function tituloLembrete(l: Lembrete, remedios: string[]): string {
  if (l.tipo === 'agua') return 'Beber água';
  return `Tomar ${remedios[l.remedio] ?? 'remédio'}`;
}
