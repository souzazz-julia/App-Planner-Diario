import type { ComponentType } from 'react';
import { IconeSacola } from '@/components/Icones';

/** Cada lista que aparece em "Minhas listas", na tela Hoje. */
export interface Lista {
  href: string;
  nome: string;
  cor: string;
  Icone: ComponentType<{ tamanho?: number }>;
}

export const LISTAS: Lista[] = [
  {
    href: '/listas/compras',
    nome: 'Compras',
    cor: '#FFE3A3',
    Icone: IconeSacola,
  },
];

export const LOCAIS_COMPRA = ['Mercado', 'Farmácia', 'Casa', 'Outros'];
