import Link from 'next/link';
import { IconeCasa } from './Icones';

/** Topo das telas de Finanças: título da tela e o botão que volta para o Planner. */
export default function CabecalhoFinancas({ titulo }: { titulo: string }) {
  return (
    <div className="linha-topo">
      <div>
        <span className="data-topo">Finanças</span>
        <h1 className="titulo-tela">{titulo}</h1>
      </div>
      <Link href="/" className="botao-modo" style={{ background: 'var(--lirio)' }}>
        <IconeCasa tamanho={20} />
        Planner
      </Link>
    </div>
  );
}
