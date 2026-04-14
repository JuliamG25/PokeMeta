import type { Pokemon, TypeDetail } from '../types/pokeapi';
import { fetchType, getStat } from '../api/pokeapi';

const ALL_TYPE_NAMES = [
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
  'fairy',
] as const;

function multiplierAgainst(
  defender: TypeDetail,
  attackerTypeName: string
): number {
  const { damage_relations: d } = defender;
  const a = attackerTypeName.toLowerCase();
  if (d.no_damage_from.some((x) => x.name === a)) return 0;
  if (d.double_damage_from.some((x) => x.name === a)) return 2;
  if (d.half_damage_from.some((x) => x.name === a)) return 0.5;
  return 1;
}

/** Multiplicador efectivo de un movimiento de tipo `attacker` contra defensores `types` */
export function combinedDefenseMultiplier(
  defenderTypes: TypeDetail[],
  attackerTypeName: string
): number {
  return defenderTypes.reduce(
    (acc, t) => acc * multiplierAgainst(t, attackerTypeName),
    1
  );
}

export type CompetitiveBreakdown = {
  offensive: number;
  bulk: number;
  speed: number;
  typingDefense: number;
  versatility: number;
  metaHeuristic: number;
  total: number;
  /** Promedio de multiplicador recibido por cada tipo ofensivo (menor = mejor defensa global) */
  avgDamageTakenMultiplier: number;
  /** Tipos que hacen ×4 o inmunidad relevante resumidos */
  worstMatchups: string[];
  bestResistances: string[];
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Heurística de “metajuego”: PokeAPI no trae uso real; aproximamos con rareza y BST */
function metaHeuristicScore(opts: {
  bst: number;
  speed: number;
  isLegendary: boolean;
  isMythical: boolean;
  moveCount: number;
  abilityCount: number;
}): number {
  const { bst, speed, isLegendary, isMythical, moveCount, abilityCount } = opts;
  let s = 0;
  s += clamp((bst / 720) * 45, 0, 45);
  s += clamp((speed / 150) * 25, 0, 25);
  s += clamp((moveCount / 80) * 15, 0, 15);
  s += clamp((abilityCount / 3) * 10, 0, 10);
  if (isLegendary) s += 3;
  if (isMythical) s += 2;
  return clamp(s, 0, 100);
}

function offensiveScore(atk: number, spa: number, spe: number): number {
  const main = Math.max(atk, spa);
  const mix = main * 0.65 + spe * 0.35;
  return clamp((mix / 170) * 100, 0, 100);
}

function bulkScore(hp: number, def: number, spd: number): number {
  const phys = hp + def;
  const special = hp + spd;
  const b = Math.max(phys, special) / 3;
  return clamp((b / 200) * 100, 0, 100);
}

function speedScore(spe: number): number {
  return clamp((spe / 150) * 100, 0, 100);
}

function versatilityScore(moveCount: number, abilitySlots: number): number {
  const m = clamp((moveCount / 60) * 70, 0, 70);
  const a = clamp((abilitySlots / 3) * 30, 0, 30);
  return clamp(m + a, 0, 100);
}

export async function analyzeCompetitive(
  pokemon: Pokemon,
  species: { is_legendary: boolean; is_mythical: boolean }
): Promise<CompetitiveBreakdown> {
  const hp = getStat(pokemon.stats, 'hp');
  const atk = getStat(pokemon.stats, 'attack');
  const def = getStat(pokemon.stats, 'defense');
  const spa = getStat(pokemon.stats, 'special-attack');
  const spd = getStat(pokemon.stats, 'special-defense');
  const spe = getStat(pokemon.stats, 'speed');
  const bst = hp + atk + def + spa + spd + spe;

  const typeNames = [...new Set(pokemon.types.map((t) => t.type.name))];
  const defenderTypes = await Promise.all(typeNames.map((n) => fetchType(n)));

  const mults: number[] = [];
  const notes: { attacker: string; mult: number }[] = [];
  for (const att of ALL_TYPE_NAMES) {
    const m = combinedDefenseMultiplier(defenderTypes, att);
    mults.push(m);
    notes.push({ attacker: att, mult: m });
  }
  const avg =
    mults.reduce((a, b) => a + b, 0) / (mults.length || 1);

  const worst = notes
    .filter((x) => x.mult >= 2)
    .sort((a, b) => b.mult - a.mult)
    .slice(0, 6)
    .map((x) => `${x.attacker} (×${x.mult})`);

  const best = notes
    .filter((x) => x.mult < 1 && x.mult > 0)
    .sort((a, b) => a.mult - b.mult)
    .slice(0, 6)
    .map((x) => `${x.attacker} (×${x.mult})`);

  const typingDefense = clamp(100 - (avg / 4) * 100, 0, 100);

  const uniqueMoves = new Set(pokemon.moves.map((m) => m.move.name)).size;
  const abilitySlots = pokemon.abilities.length;

  const off = offensiveScore(atk, spa, spe);
  const bulk = bulkScore(hp, def, spd);
  const spdScr = speedScore(spe);
  const vers = versatilityScore(uniqueMoves, abilitySlots);
  const meta = metaHeuristicScore({
    bst,
    speed: spe,
    isLegendary: species.is_legendary,
    isMythical: species.is_mythical,
    moveCount: uniqueMoves,
    abilityCount: abilitySlots,
  });

  const total = clamp(
    off * 0.22 +
      bulk * 0.18 +
      spdScr * 0.15 +
      typingDefense * 0.2 +
      vers * 0.12 +
      meta * 0.13,
    0,
    100
  );

  return {
    offensive: Math.round(off),
    bulk: Math.round(bulk),
    speed: Math.round(spdScr),
    typingDefense: Math.round(typingDefense),
    versatility: Math.round(vers),
    metaHeuristic: Math.round(meta),
    total: Math.round(total * 10) / 10,
    avgDamageTakenMultiplier: Math.round(avg * 1000) / 1000,
    worstMatchups: worst,
    bestResistances: best,
  };
}
