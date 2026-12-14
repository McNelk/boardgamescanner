import type { Game } from './api';

export function playersText(g: Game): string | null {
  const a = g.minPlayers;
  const b = g.maxPlayers;
  if (!a && !b) return null;
  if (a && b && a !== b) return `${a}–${b} players`;
  const n = a || b;
  return `${n} ${n === 1 ? 'player' : 'players'}`;
}

export function facts(g: Game): string[] {
  return [
    g.year ? String(g.year) : null,
    playersText(g),
    g.playTime ? `${g.playTime} min` : null,
    g.minAge ? `${g.minAge}+` : null,
  ].filter((x): x is string => !!x);
}