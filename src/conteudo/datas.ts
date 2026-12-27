import { CODIGOS, type Idioma } from '../idiomas/idioma';

const FORMATO = /^\d{4}-\d{2}-\d{2}$/;

/** Aceita a data que o YAML já converteu ou um texto AAAA-MM-DD. */
export function lerData(valor: unknown): Date {
  const data =
    valor instanceof Date
      ? valor
      : new Date(typeof valor === 'string' && FORMATO.test(valor) ? valor : NaN);
  const valida = !Number.isNaN(data.getTime());
  // 2026-02-31 não falha em todo motor: alguns avançam para março.
  const mesmoDia = typeof valor !== 'string' || (valida && data.toISOString().startsWith(valor));
  if (!valida || !mesmoDia) throw new Error('data inválida: use o formato AAAA-MM-DD');
  return data;
}

// Em UTC, porque o YAML lê a data como meia-noite UTC. No fuso do Brasil, ela viraria o dia anterior.
export function formatarData(data: Date, idioma: Idioma = 'pt'): string {
  return new Intl.DateTimeFormat(CODIGOS[idioma], { dateStyle: 'long', timeZone: 'UTC' }).format(data);
}
