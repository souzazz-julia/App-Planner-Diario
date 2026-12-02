'use client';

import { Suspense } from 'react';
import FormularioLembrete from './FormularioLembrete';

export default function EditarLembrete() {
  return (
    <Suspense fallback={<main className="carregando" />}>
      <FormularioLembrete />
    </Suspense>
  );
}
