import type { Phase } from './voyage';

/** What the ship says at each movement of a voyage, short enough to be said within it. Works for any project: the name is the only variable. */
export function announcement(phase: Phase, name: string): string | null {
  switch (phase) {
    case 'plot': return `Setting course for ${name}.`;
    case 'burn': return 'Drive ready.';
    case 'cruise': return 'All systems nominal.';
    case 'approach': return `Approaching ${name}.`;
    case 'arrived': return `We've reached ${name}. Welcome aboard.`;
    default: return null;
  }
}
/** Names set in capitals are words, not initials; voices would otherwise spell them out. */
export const sayable = (name: string) => name.replace(/\b[A-Z]{3,}\b/g, word => word[0] + word.slice(1).toLowerCase());
export const spoken = (phase: Phase, name: string) => announcement(phase, sayable(name));
