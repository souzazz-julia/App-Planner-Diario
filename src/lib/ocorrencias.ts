import { deIso } from './datas';
import type { Dados, Item } from './store';

const NOMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function repete(it: Item): boolean {
  return !!it.repetir && it.repetir.length > 0;
}

/** O item acontece nesse dia? Itens que se repetem valem a partir do dia de início. */
export function ocorreEm(it: Item, iso: string): boolean {
  if (!repete(it)) return it.dia === iso;
  if (iso < it.dia || (it.excecoes ?? []).includes(iso)) return false;
  return it.repetir!.includes(deIso(iso).getDay());
}

/** Os itens de um dia, já com "feita" calculada para aquele dia. */
export function itensDoDia(itens: Item[], iso: string): Item[] {
  return itens
    .filter((it) => ocorreEm(it, iso))
    .map((it) => (repete(it) ? { ...it, dia: iso, feita: (it.feitasEm ?? []).includes(iso) } : it));
}

/** Marca ou desmarca uma tarefa como feita nesse dia. */
export function alternarFeita(d: Dados, id: string, iso: string): Dados {
  return {
    ...d,
    itens: d.itens.map((it) => {
      if (it.id !== id) return it;
      if (!repete(it)) return { ...it, feita: !it.feita };
      const feitas = it.feitasEm ?? [];
      return { ...it, feitasEm: feitas.includes(iso) ? feitas.filter((x) => x !== iso) : [...feitas, iso] };
    }),
  };
}

/** Apaga só um dia de um item que se repete. */
export function apagarSoUmDia(d: Dados, id: string, iso: string): Dados {
  return {
    ...d,
    itens: d.itens.map((it) => (it.id === id ? { ...it, excecoes: [...(it.excecoes ?? []), iso] } : it)),
  };
}

/** "Todo dia", "Seg a sex", "Fim de semana" ou "ter, qui e sáb" */
export function resumoRepeticao(dias: number[]): string {
  const d = [...dias].sort((a, b) => a - b);
  if (d.length === 7) return 'Todo dia';
  if (d.join() === '1,2,3,4,5') return 'Seg a sex';
  if (d.join() === '0,6') return 'Fim de semana';
  const nomes = d.map((i) => NOMES[i]);
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0] ?? '';
}
