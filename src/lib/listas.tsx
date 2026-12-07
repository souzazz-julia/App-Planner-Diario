import type { ComponentType } from 'react';
import { IconeClaquete, IconeLugar, IconeSacola } from '@/components/Icones';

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
  {
    href: '/listas/midia',
    nome: 'Mídia',
    cor: '#CBB7F5',
    Icone: IconeClaquete,
  },
  {
    href: '/listas/passeios',
    nome: 'Passeios',
    cor: '#BFE8C8',
    Icone: IconeLugar,
  },
];

export const LOCAIS_COMPRA = ['Mercado', 'Farmácia', 'Casa', 'Fashion', 'Outros'];
