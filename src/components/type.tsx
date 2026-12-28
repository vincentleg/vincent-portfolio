import type { CSSProperties } from 'react';
/** Titles that unveil themselves with CSS alone: they are complete HTML, and stay readable if nothing ever moves. */
const at = (i: number, n = 0) => ({ '--i': i, '--from': i - (n - 1) / 2 }) as CSSProperties;
/** Word by word, each rising from behind its own edge. */
export function Words({ children }: { children: string }) { return <>{children.split(' ').map((word, i) => <span key={i}>{i > 0 && ' '}<span className="rise-word"><span style={at(i)}>{word}</span></span></span>)}</>; }
/** Letter by letter, for a name: the letters close in from a wide spread while light passes over them. */
export function Letters({ children, from = 0, of = children.length }: { children: string; from?: number; of?: number }) { return <>{[...children].map((letter, i) => <span key={i} className="glyph" data-letter={letter} style={at(from + i, of)}>{letter}</span>)}</>; }
