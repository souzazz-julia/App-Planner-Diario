import { nomeDoMes } from '@/lib/financas';
import { IconeAvancar, IconeVoltar } from './Icones';

/** Setas para trocar de mês, com o nome do mês no meio. */
export default function SeletorMes({ mes, trocar }: { mes: string; trocar: (n: number) => void }) {
  return (
    <div className="seletor-mes">
      <button className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Mês anterior" onClick={() => trocar(-1)}>
        <IconeVoltar />
      </button>
      <strong>{nomeDoMes(mes)}</strong>
      <button className="botao-icone" style={{ background: 'var(--cinza)' }} aria-label="Próximo mês" onClick={() => trocar(1)}>
        <IconeAvancar />
      </button>
    </div>
  );
}
