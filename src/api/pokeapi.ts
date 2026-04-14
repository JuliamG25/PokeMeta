import type {
  Pokemon,
  PokemonListResponse,
  PokemonSpecies,
  TypeDetail,
  GenerationResponse,
  HabitatOrColorResponse,
  NamedListResponse,
  MoveDetail,
} from '../types/pokeapi';

const BASE = 'https://pokeapi.co/api/v2';

const typeCache = new Map<string, TypeDetail & { pokemon?: { pokemon: { name: string }; slot: number }[] }>();
const moveCache = new Map<string, MoveDetail>();

export async function fetchMove(nameOrId: string | number): Promise<MoveDetail> {
  const key = String(nameOrId).trim().toLowerCase().replace(/\s+/g, '-');
  const hit = moveCache.get(key);
  if (hit) return hit;
  const res = await fetch(`${BASE}/move/${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error(`Movimiento no encontrado (${res.status})`);
  const data = (await res.json()) as MoveDetail;
  moveCache.set(key, data);
  return data;
}

export async function fetchPokemon(nameOrId: string | number): Promise<Pokemon> {
  const q = String(nameOrId).trim().toLowerCase().replace(/\s+/g, '-');
  const res = await fetch(`${BASE}/pokemon/${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error(`Pokémon no encontrado (${res.status})`);
  return res.json() as Promise<Pokemon>;
}

export async function fetchPokemonSpecies(idOrName: string | number): Promise<PokemonSpecies> {
  const q =
    typeof idOrName === 'number'
      ? String(idOrName)
      : String(idOrName).trim().toLowerCase().replace(/\s+/g, '-');
  const res = await fetch(`${BASE}/pokemon-species/${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error(`Especies no encontrada (${res.status})`);
  return res.json() as Promise<PokemonSpecies>;
}

export async function fetchType(name: string): Promise<TypeDetail> {
  const key = name.toLowerCase();
  const hit = typeCache.get(key);
  if (hit) return hit;
  const res = await fetch(`${BASE}/type/${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error(`Tipo no encontrado (${res.status})`);
  const data = (await res.json()) as TypeDetail & {
    pokemon?: { pokemon: { name: string }; slot: number }[];
  };
  typeCache.set(key, data);
  return data;
}

/** Nombres de Pokémon que tienen ese tipo (incluye formas). */
export async function fetchPokemonNamesForType(typeSlug: string): Promise<string[]> {
  const t = (await fetchType(typeSlug)) as TypeDetail & {
    pokemon?: { pokemon: { name: string }; slot: number }[];
  };
  if (!t.pokemon?.length) return [];
  return t.pokemon.map((p) => p.pokemon.name);
}

export async function fetchGeneration(genId: number): Promise<GenerationResponse> {
  const res = await fetch(`${BASE}/generation/${genId}`);
  if (!res.ok) throw new Error(`Generación no encontrada (${res.status})`);
  return res.json() as Promise<GenerationResponse>;
}

export async function fetchHabitat(slug: string): Promise<HabitatOrColorResponse> {
  const res = await fetch(`${BASE}/habitat/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`Hábitat no encontrado (${res.status})`);
  return res.json() as Promise<HabitatOrColorResponse>;
}

export async function fetchPokemonColor(slug: string): Promise<HabitatOrColorResponse> {
  const res = await fetch(`${BASE}/pokemon-color/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`Color no encontrado (${res.status})`);
  return res.json() as Promise<HabitatOrColorResponse>;
}

export async function fetchHabitatList(): Promise<{ name: string; label: string }[]> {
  const res = await fetch(`${BASE}/habitat?limit=50`);
  if (!res.ok) return [];
  const data = (await res.json()) as NamedListResponse;
  return data.results.map((r) => ({
    name: r.name,
    label: r.name.replace(/-/g, ' '),
  }));
}

export async function fetchPokemonColorList(): Promise<{ name: string; label: string }[]> {
  const res = await fetch(`${BASE}/pokemon-color?limit=50`);
  if (!res.ok) return [];
  const data = (await res.json()) as NamedListResponse;
  return data.results.map((r) => ({
    name: r.name,
    label: r.name.replace(/-/g, ' '),
  }));
}

export async function fetchSpeciesCount(): Promise<number> {
  const res = await fetch(`${BASE}/pokemon-species?limit=0`);
  if (!res.ok) return 1025;
  const data = (await res.json()) as { count: number };
  return data.count;
}

/**
 * Mapa: nombre de especie → true si evoluciona de otra (tiene evolves_from).
 * Sirve para filtrar “sin evolución previa” vs “con evolución previa”.
 */
export async function buildSpeciesEvolutionMap(
  onProgress?: (ratio: number) => void
): Promise<Map<string, boolean>> {
  const map = new Map<string, boolean>();
  const count = await fetchSpeciesCount();
  const chunk = 36;
  let done = 0;
  for (let start = 1; start <= count; start += chunk) {
    const ids: number[] = [];
    for (let i = 0; i < chunk && start + i <= count; i++) ids.push(start + i);
    const results = await Promise.all(
      ids.map((id) =>
        fetch(`${BASE}/pokemon-species/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    );
    for (const raw of results) {
      if (!raw || typeof raw !== 'object') continue;
      const sp = raw as PokemonSpecies;
      if (sp.name) {
        map.set(sp.name, sp.evolves_from_species !== null);
      }
    }
    done += ids.length;
    onProgress?.(Math.min(1, done / count));
  }
  return map;
}

/** ID de Pokédex (entrada en la API) por nombre de Pokémon */
export async function fetchPokemonListWithDex(limit = 1025): Promise<{
  names: string[];
  dexByName: Map<string, number>;
}> {
  const res = await fetch(`${BASE}/pokemon?limit=${limit}`);
  if (!res.ok) throw new Error('No se pudo cargar la lista');
  const data = (await res.json()) as PokemonListResponse;
  const dexByName = new Map<string, number>();
  const names: string[] = [];
  for (const r of data.results) {
    names.push(r.name);
    const m = /\/(\d+)\/?$/.exec(r.url);
    dexByName.set(r.name, m ? Number(m[1]) : 0);
  }
  return { names, dexByName };
}

export async function fetchPokemonNamesPage(limit = 1025): Promise<string[]> {
  const { names } = await fetchPokemonListWithDex(limit);
  return names;
}

/** Lista de movimientos (slug) e ID de movimiento en la API */
export async function fetchMoveListWithDex(limit = 1000): Promise<{
  names: string[];
  dexByName: Map<string, number>;
}> {
  const res = await fetch(`${BASE}/move?limit=${limit}`);
  if (!res.ok) throw new Error('No se pudo cargar la lista de movimientos');
  const data = (await res.json()) as PokemonListResponse;
  const dexByName = new Map<string, number>();
  const names: string[] = [];
  for (const r of data.results) {
    names.push(r.name);
    const m = /\/(\d+)\/?$/.exec(r.url);
    dexByName.set(r.name, m ? Number(m[1]) : 0);
  }
  return { names, dexByName };
}

export function getStat(stats: Pokemon['stats'], key: string): number {
  const s = stats.find((x) => x.stat.name === key);
  return s?.base_stat ?? 0;
}
