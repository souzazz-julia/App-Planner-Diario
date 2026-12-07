'use client';

import Link from 'next/link';
import { LISTAS } from '@/lib/listas';
import { usePlanner } from '@/lib/store';

export default function MinhasListas() {
  const { dados } = usePlanner();
  return (
    <section className="minhas-listas" aria-labelledby="titulo-listas">
      <h2 id="titulo-listas">Minhas listas</h2>
      <div className="trilho-listas">
        {LISTAS.map(({ href, nome, cor, Icone, contagem }) => (
          <Link key={href} href={href} className="card-lista" style={{ background: cor }}>
            <span className="bola">
              <Icone tamanho={22} />
            </span>
            <strong>{nome}</strong>
            <span>{contagem(dados)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
