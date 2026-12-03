// Funções de data e hora usadas em todo o app.
// Tudo é calculado no horário local do aparelho.

export const DIAS_CURTOS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Data no formato 2026-12-01 (sem fuso, no horário local). */
export function isoDia(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

/** Converte "2026-12-01" em Date (meia-noite local). */
export function deIso(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** "20:30" -> 1230 minutos desde a meia-noite. */
export function paraMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

/** 1230 -> "20:30" */
export function paraHora(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** 90 -> "1h30", 60 -> "1h", 15 -> "15 min" */
export function formatarDuracao(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  return resto ? `${h}h${String(resto).padStart(2, '0')}` : `${h}h`;
}

/** "terça, 1 de dezembro" */
export function dataPorExtenso(d: Date): string {
  return `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "Qui, 26 nov" (cabe numa linha só) */
export function dataCurta(d: Date): string {
  const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return `${dias[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
}

/** Os 7 dias (domingo a sábado) da semana que contém a data. */
export function diasDaSemana(d: Date): Date[] {
  const domingo = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) =>
    new Date(domingo.getFullYear(), domingo.getMonth(), domingo.getDate() + i),
  );
}

/** Todos os dias do mês da data. */
export function diasDoMes(d: Date): Date[] {
  const total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Array.from({ length: total }, (_, i) => new Date(d.getFullYear(), d.getMonth(), i + 1));
}

/** 1200 -> "1,2 L" */
export function formatarLitros(ml: number): string {
  return `${(ml / 1000).toFixed(1).replace('.', ',')} L`;
}

export function saudacao(d: Date): string {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function ehDia(d: Date): boolean {
  const h = d.getHours();
  return h >= 6 && h < 18;
}
