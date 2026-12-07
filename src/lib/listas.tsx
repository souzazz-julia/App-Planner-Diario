import type { ComponentType } from 'react';
import { IconeSacola } from '@/components/Icones';
import type { Dados } from './store';

/** Cada lista que aparece em "Minhas listas", na tela Hoje. */
export interface Lista {
  href: string;
  nome: string;
  cor: string;
  Icone: ComponentType<{ tamanho?: number }>;
  contagem: (d: Dados) => string;
}

export const LISTAS: Lista[] = [
  {
    href: '/listas/compras',
    nome: 'Compras',
    cor: '#FFE3A3',
    Icone: IconeSacola,
    contagem: (d) => {
      const n = d.compras.filter((c) => !c.feito).length;
      return n === 0 ? 'tudo comprado' : `${n} para comprar`;
    },
  },
];

export const LOCAIS_COMPRA = ['Mercado', 'Farmácia', 'Casa', 'Outros'];
