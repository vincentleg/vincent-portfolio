import type { Phase } from './voyage';

/** The line of text shown at each movement of a voyage. Works for any project: the name is the only variable. */
export function subtitle(phase: Phase, name: string): string | null {
  switch (phase) {
    case 'plot': return `Setting course for ${name}.`;
    case 'burn': return 'Departure sequence initiated.';
    case 'cruise': return 'Faster than light. All systems nominal.';
    case 'approach': return `Approaching ${name}.`;
    case 'arrived': return 'Orbital insertion complete. Mission briefing available.';
    default: return null;
  }
}
