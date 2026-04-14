import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchPokemon, fetchPokemonSpecies } from '../api/pokeapi';
import { analyzeCompetitive } from '../scoring/competitive';
import { TOP_POKEMON_CANDIDATES } from '../constants/topPokemon';
import { speciesDisplayName } from '../utils/i18n';
import { colors } from '../theme/colors';
import { pokemonSpriteUrl } from '../constants/sprites';

type Row = {
  name: string;
  displayName: string;
  total: number;
  bst: number;
  id: number;
};

type Props = {
  onBack: () => void;
  onOpenPokemon: (name: string) => void;
};

const BATCH = 8;

export function BestPokemonScreen({ onBack, onOpenPokemon }: Props) {
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const unique = [...new Set(TOP_POKEMON_CANDIDATES)];
        const out: Row[] = [];
        for (let i = 0; i < unique.length; i += BATCH) {
          const chunk = unique.slice(i, i + BATCH);
          const batch = await Promise.all(
            chunk.map(async (slug) => {
              try {
                const p = await fetchPokemon(slug);
                const sp = await fetchPokemonSpecies(p.id);
                const br = await analyzeCompetitive(p, {
                  is_legendary: sp.is_legendary,
                  is_mythical: sp.is_mythical,
                });
                const bst = p.stats.reduce((a, s) => a + s.base_stat, 0);
                return {
                  name: p.name,
                  displayName: speciesDisplayName(sp, p.name),
                  total: br.total,
                  bst,
                  id: p.id,
                } satisfies Row;
              } catch {
                return null;
              }
            })
          );
          for (const r of batch) {
            if (r) out.push(r);
          }
          if (!alive) return;
        }
        out.sort((a, b) => b.total - a.total);
        if (alive) setRows(out);
      } catch {
        if (alive) setErr('No se pudo cargar el ranking.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: Row; index: number }) => (
      <TouchableOpacity
        style={styles.row}
        onPress={() => onOpenPokemon(item.name)}
        activeOpacity={0.75}
      >
        <Text style={styles.rank}>#{index + 1}</Text>
        <View style={styles.rowBody}>
          <Text style={styles.rowName}>{item.displayName}</Text>
          <Text style={styles.rowMeta}>
            Puntaje {item.total} · BST {item.bst}
          </Text>
        </View>
        <Image
          source={{ uri: pokemonSpriteUrl(item.id) }}
          style={styles.sprite}
          resizeMode="contain"
        />
        <Text style={styles.chev}>›</Text>
      </TouchableOpacity>
    ),
    [onOpenPokemon]
  );

  return (
    <View
      style={[
        styles.safe,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} hitSlop={12}>
          <Text style={styles.back}>← Menú</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.title}>Mejores Pokémon</Text>
      <Text style={styles.sub}>
        Orden por puntaje heurístico (misma fórmula que el análisis en detalle). No es tier
        oficial Smogon.
      </Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>Calculando ranking…</Text>
        </View>
      ) : err ? (
        <Text style={styles.err}>{err}</Text>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.name}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.muted}>Sin datos.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  back: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 20,
  },
  sub: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 20,
    marginTop: 6,
    marginBottom: 16,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  muted: { color: colors.textMuted, marginTop: 12 },
  err: { color: colors.danger, paddingHorizontal: 20 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  rank: {
    width: 40,
    fontWeight: '800',
    color: colors.accent,
    fontSize: 16,
  },
  rowBody: { flex: 1, minWidth: 0 },
  sprite: {
    width: 48,
    height: 48,
    marginLeft: 8,
  },
  rowName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  rowMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  chev: { color: colors.textMuted, fontSize: 22, paddingLeft: 8 },
});
