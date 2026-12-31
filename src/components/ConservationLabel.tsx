import { CONSERVATION_LABELS, type ConservationStatus } from '../types/biodiversity';

interface ConservationLabelProps {
  status: ConservationStatus;
  compact?: boolean;
  className?: string;
}

const STATUS_STYLES: Record<ConservationStatus, { text: string; swatch: string }> = {
  CR: {
    text: 'text-red-800 dark:text-red-300',
    swatch: 'bg-red-800 dark:bg-red-400',
  },
  EN: {
    text: 'text-orange-800 dark:text-orange-300',
    swatch: 'bg-orange-700 dark:bg-orange-400',
  },
  VU: {
    text: 'text-amber-800 dark:text-amber-300',
    swatch: 'bg-amber-700 dark:bg-amber-400',
  },
  NT: {
    text: 'text-stone-700 dark:text-stone-300',
    swatch: 'bg-stone-600 dark:bg-stone-400',
  },
  LC: {
    text: 'text-emerald-900 dark:text-emerald-300',
    swatch: 'bg-emerald-800 dark:bg-emerald-400',
  },
  DD: {
    text: 'text-neutral-600 dark:text-neutral-400',
    swatch: 'bg-neutral-500 dark:bg-neutral-400',
  },
  NE: {
    text: 'text-neutral-600 dark:text-neutral-400',
    swatch: 'bg-neutral-400 dark:bg-neutral-500',
  },
};

export function ConservationLabel({ status, compact = false, className = '' }: ConservationLabelProps) {
  const tone = STATUS_STYLES[status];
  const full = CONSERVATION_LABELS[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium tracking-wide whitespace-nowrap ${tone.text} ${className}`}
      title={`IUCN Red List category: ${full} (${status})`}
    >
      <span
        aria-hidden="true"
        className={`inline-block w-2 h-2 shrink-0 ${tone.swatch}`}
      />
      <span className="font-mono tabular-nums font-semibold">{status}</span>
      {!compact && <span className="font-sans font-normal">{full}</span>}
    </span>
  );
}
