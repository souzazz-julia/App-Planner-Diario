'use client';

import Link from 'next/link';
import { LISTAS } from '@/lib/listas';

export default function MinhasListas() {
  return (
    <section className="minhas-listas" aria-labelledby="titulo-listas">
      <h2 id="titulo-listas">Minhas listas</h2>
      <div className="trilho-listas">
        {LISTAS.map(({ href, nome, cor, Icone }) => (
          <Link key={href} href={href} className="card-lista" style={{ background: cor }}>
            <span className="bola">
              <Icone tamanho={22} />
            </span>
            <strong>{nome}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}
