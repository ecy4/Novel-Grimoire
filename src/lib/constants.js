export const NOVEL_STATUSES = ['Leyendo', 'En pausa', 'Terminada', 'Abandonada'];

export const DEFAULT_WORLD_CATEGORIES = [
  'Cielos / Planos',
  'Continentes / Reinos',
  'Ciudades / Regiones',
  'Sectas / Clanes',
  'Lugares Prohibidos',
  'Otros',
];

export const DEFAULT_CHARACTER_ROLES = [
  'Protagonista',
  'Interés amoroso / Harem',
  'Aliado',
  'Maestro',
  'Enemigo',
  'Secundario',
];

export const CHARACTER_STATUSES = [
  'Vivo',
  'Muerto',
  'Desaparecido',
  'Desconocido',
];

export const CHARACTER_STATUS_STYLES = {
  Vivo: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  Muerto: {
    badge: 'bg-red-500/10 text-red-300 border-red-500/25',
    dot: 'bg-red-400',
  },
  Desaparecido: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  Desconocido: {
    badge: 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30',
    dot: 'bg-zinc-500',
  },
};

export const SUGGESTED_NOTE_TAGS = [
  'Técnica Marcial',
  'Tesoro / Artefacto',
  'Píldora / Alquimia',
  'Línea de Tiempo',
  'Teoría',
  'Glosario',
];

export const NOVEL_STATUS_STYLES = {
  Leyendo: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  'En pausa': {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  Terminada: {
    badge: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400',
  },
  Abandonada: {
    badge: 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30',
    dot: 'bg-zinc-500',
  },
};

export function formatShortDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
