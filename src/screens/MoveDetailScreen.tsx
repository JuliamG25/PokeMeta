import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchMove } from '../api/pokeapi';
import {
  moveEffectShort,
  moveNameEs,
  typeNameEs,
  damageClassEs,
} from '../utils/i18n';
import { TypeBadge } from '../components/TypeBadge';
import { colors } from '../theme/colors';
import { pokemonIdFromResourceUrl, pokemonSpriteUrl } from '../constants/sprites';
import type { MoveDetail } from '../types/pokeapi';

export type PokemonResume = {
  pokemon: string;
  from: 'pokedex' | 'best' | 'move';
  moveSlug?: string;
};

type Props = {
  slug: string;
  resume?: PokemonResume;
  onBack: () => void;
  onOpenPokemon: (name: string) => void;
};

function statLabel(v: number | null, suffix = ''): string {
  if (v === null) return '—';
  return `${v}${suffix}`;
}

export function MoveDetailScreen({ slug, resume, onBack, onOpenPokemon }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [move, setMove] = useState<MoveDetail | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const m = await fetchMove(slug);
        if (alive) setMove(m);
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : 'Error');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  const chrome = {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  if (loading) {
    return (
      <View style={[styles.safe, chrome]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>Cargando movimiento…</Text>
        </View>
      </View>
    );
  }

  if (err || !move) {
    return (
      <View style={[styles.safe, chrome]}>
        <View style={styles.center}>
          <Text style={styles.err}>{err ?? 'Sin datos'}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backBtnText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const label = moveNameEs(move);
  const effect = moveEffectShort(move);
  const learners = move.learned_by_pokemon ?? [];

  const header = (
    <View style={styles.headerBlock}>
      <TouchableOpacity onPress={onBack} style={styles.backLink}>
        <Text style={styles.backLinkText}>← {resume ? 'Pokémon' : 'Ataques'}</Text>
      </TouchableOpacity>

      <Text style={styles.title}>{label}</Text>
      <Text style={styles.slug}>{move.name}</Text>

      <View style={styles.rowBadges}>
        <View style={styles.dcBadge}>
          <Text style={styles.dcText}>{damageClassEs(move.damage_class.name)}</Text>
        </View>
        <TypeBadge slug={move.type.name} label={typeNameEs(move.type.name)} size="md" />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLab}>Potencia</Text>
          <Text style={styles.statVal}>{statLabel(move.power)}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLab}>Precisión</Text>
          <Text style={styles.statVal}>{statLabel(move.accuracy, '%')}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLab}>PP</Text>
          <Text style={styles.statVal}>{statLabel(move.pp)}</Text>
        </View>
      </View>

      <Text style={styles.section}>Efecto</Text>
      <View style={styles.card}>
        <Text style={styles.effectBody}>{effect}</Text>
      </View>

      <Text style={styles.section}>Aprendido por ({learners.length})</Text>
      <Text style={styles.hint}>
        Pokémon que pueden aprender este movimiento (incluye formas alternativas).
      </Text>
    </View>
  );

  return (
    <View style={[styles.safe, chrome]}>
      <FlatList
        data={learners}
        keyExtractor={(item) => item.name}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.listContent, { paddingBottom: 24 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const pid = pokemonIdFromResourceUrl(item.url);
          return (
            <TouchableOpacity
              style={styles.pokeRow}
              onPress={() => onOpenPokemon(item.name)}
              activeOpacity={0.75}
            >
              <Text style={styles.pokeName} numberOfLines={1}>
                {item.name.replace(/-/g, ' ')}
              </Text>
              {pid ? (
                <Image
                  source={{ uri: pokemonSpriteUrl(pid) }}
                  style={styles.pokeSprite}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.pokeSpritePh} />
              )}
              <Text style={styles.chev}>›</Text>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.muted}>Ninguno listado.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  listContent: { paddingHorizontal: 20, paddingTop: 0 },
  headerBlock: { paddingTop: 4 },
  backLink: { marginBottom: 8 },
  backLinkText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  slug: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 12,
    textTransform: 'capitalize',
  },
  rowBadges: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  dcBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  dcText: { color: colors.text, fontWeight: '700', fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  statLab: { color: colors.textMuted, fontSize: 11, marginBottom: 4 },
  statVal: { color: colors.text, fontSize: 18, fontWeight: '800' },
  section: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 16,
  },
  effectBody: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  pokeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 8,
  },
  pokeName: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  pokeSprite: {
    width: 44,
    height: 44,
  },
  pokeSpritePh: {
    width: 44,
    height: 44,
  },
  chev: { color: colors.textMuted, fontSize: 20, marginLeft: 2 },
  muted: { color: colors.textMuted, fontSize: 14, paddingVertical: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  err: { color: colors.danger, marginBottom: 16, textAlign: 'center' },
  backBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: { color: '#fff', fontWeight: '700' },
});
