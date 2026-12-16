// Ícones em traço (SVG), todos herdam a cor do texto (currentColor).

type P = { tamanho?: number; espessura?: number };

const base = (t: number, e: number) => ({
  width: t,
  height: t,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: e,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconeSino = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
);
export const IconeCasa = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
);
export const IconeGrafico = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></svg>
);
export const IconeCaixa = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M4 13l2.5-8h11L20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M4 13h5l1 2h4l1-2h5" /></svg>
);
export const IconeRepetir = ({ tamanho = 13, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>
);
export const IconeMais = ({ tamanho = 26, espessura = 2.6 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconePessoa = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const IconeDesfazer = ({ tamanho = 16, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
);
export const IconeCheck = ({ tamanho = 14, espessura = 3.5 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const IconeCheckCirculo = ({ tamanho = 22, espessura = 2.2 }: P) => (
  <svg {...base(tamanho, espessura)}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>
);
export const IconeCalendario = ({ tamanho = 14, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
);
export const IconeNota = ({ tamanho = 13, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></svg>
);
export const IconeRelogio = ({ tamanho = 20, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /></svg>
);
export const IconeFechar = ({ tamanho = 20, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconeLixo = ({ tamanho = 16, espessura = 2.2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
);
export const IconeLapis = ({ tamanho = 16, espessura = 2.2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>
);
export const IconePrazo = ({ tamanho = 14, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
);

/** Sol com nuvem (dia) ou lua com estrelas (noite). */
export function IconeCeu({ dia }: { dia: boolean }) {
  if (dia) {
    return (
      <svg width="96" height="72" viewBox="0 0 96 72" role="img" aria-label="Sol com nuvem">
        <circle cx="60" cy="26" r="24" fill="#FFD98A" opacity="0.3" />
        <circle cx="60" cy="26" r="18" fill="#FFD98A" />
        <path d="M22 60h48a14 14 0 0 0 0-28 18 18 0 0 0-34 6 11 11 0 0 0-14 22z" fill="#F2C7DB" />
        <path d="M26 60h44a12 12 0 0 0 0-24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg width="96" height="72" viewBox="0 0 96 72" role="img" aria-label="Lua com nuvem">
      <circle cx="60" cy="24" r="17" fill="#FFE7A8" />
      <circle cx="68" cy="18" r="14" fill="var(--fundo)" />
      <path d="M84 8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#CBB7F5" />
      <path d="M34 10l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#CBB7F5" />
      <path d="M22 60h48a14 14 0 0 0 0-28 18 18 0 0 0-34 6 11 11 0 0 0-14 22z" fill="#CBB7F5" />
      <path d="M26 60h44a12 12 0 0 0 0-24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}
export const IconeSacola = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const IconeVoltar = ({ tamanho = 20, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M15 5l-7 7 7 7" /></svg>
);
export const IconeAvancar = ({ tamanho = 20, espessura = 2.4 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M9 5l7 7-7 7" /></svg>
);
export const IconeCarteira = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M4 7a2 2 0 0 1 2-2h11v4" /><rect x="3" y="8" width="18" height="12" rx="3" /><path d="M16 14h2" /></svg>
);
export const IconeCartao = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10.5h18M7 15h4" /></svg>
);
export const IconePizza = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M12 3a9 9 0 1 0 9 9h-9z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15z" /></svg>
);
export const IconeClaquete =({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M4 11h16v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M3.4 7.1l15.8-2.8.7 3.9-15.8 2.8z" /><path d="M8.2 6.3l2.4 3.1M13.2 5.4l2.4 3.1" /></svg>
);
export const IconeDado = ({ tamanho = 20, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01" strokeWidth={3.2} /></svg>
);
export const IconeLugar = ({ tamanho = 22, espessura = 2 }: P) => (
  <svg {...base(tamanho, espessura)}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
