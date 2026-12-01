'use client';

import { Suspense } from 'react';
import Formulario from './Formulario';

export default function NovoItem() {
  return (
    <Suspense fallback={<main className="carregando" />}>
      <Formulario />
    </Suspense>
  );
}
