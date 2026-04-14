import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchPokemon, fetchPokemonSpecies, fetchMove } from '../api/pokeapi';
import { analyzeCompetitive, type CompetitiveBreakdown } from '../scoring/competitive';
import { StatBar } from '../components/StatBar';
import { ScoreCard } from '../components/ScoreCard';
import { colors } from '../theme/colors';
import { moveNameEs, speciesDisplayName, typeNameEs } from '../utils/i18n';
import { TypeBadge } from '../components/TypeBadge';

type MoveRow = { slug: string; label: string; typeSlug: string };

type Props = {
  name: string;
  onBack: () => void;
  onOpenMove: (slug: string) => void;
};

export function DetailScreen({ name, onBack, onOpenMove }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [breakdown, setBreakdown] = useState<CompetitiveBreakdown | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [sprite, setSprite] = useState<string | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [abilities, setAbilities] = useState<string[]>([]);
  const [moveRows, setMoveRows] = useState<MoveRow[]>([]);
  const [loadingMoves, setLoadingMoves] = useState(false);
  const [bst, setBst] = useState(0);
  const [stats, setStats] = useState<{ key: string; value: number }[]>([]);
  const [flags, setFlags] = useState({ legendary: false, mythical: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      setMoveRows([]);
      try {
        const p = await fetchPokemon(name);
        const sp = await fetchPokemonSpecies(p.id);
        const analysis = await analyzeCompetitive(p, {
          is_legendary: sp.is_legendary,
          is_mythical: sp.is_mythical,
        });
        if (!alive) return;
        setDisplayName(speciesDisplayName(sp, p.name));
        const art =
          p.sprites.other?.['official-artwork']?.front_default ??
          p.sprites.front_default;
        setSprite(art);
        setTypes(p.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name));
        setAbilities(p.abilities.map((a) => a.ability.name.replace(/-/g, ' ')));
        const st = p.stats.map((s) => ({
          key: s.stat.name,
          value: s.base_stat,
        }));
        setStats(st);
        setBst(st.reduce((a, x) => a + x.value, 0));
        setFlags({
          legendary: sp.is_legendary,
          mythical: sp.is_mythical,
        });
        setBreakdown(analysis);

        const uniq = [...new Set(p.moves.map((m) => m.move.name))].sort();
        if (alive) setLoadingMoves(true);
        try {
          const rows: MoveRow[] = [];
          const batch = 20;
          for (let i = 0; i < uniq.length; i += batch) {
            if (!alive) return;
            const part = uniq.slice(i, i + batch);
            const fetched = await Promise.all(
              part.map((slug) => fetchMove(slug).catch(() => null))
            );
            for (const m of fetched) {
              if (m) {
                rows.push({
                  slug: m.name,
                  label: moveNameEs(m),
                  typeSlug: m.type.name,
                });
              }
            }
          }
          rows.sort((a, b) => a.label.localeCompare(b.label, 'es'));
          if (alive) setMoveRows(rows);
        } finally {
          if (alive) setLoadingMoves(false);
        }
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : 'Error desconocido');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [name]);

  const chrome = {
    paddingTop: insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
    paddingBottom: insets.bottom,
  };

  if (loading) {
    return (
      <View style={[styles.safe, chrome]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>Analizando…</Text>
        </View>
      </View>
    );
  }

  if (err || !breakdown) {
    return (
      <View style={[styles.safe, chrome]}>
        <View style={styles.center}>
          <Text style={styles.error}>{err ?? 'Sin datos'}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backBtnText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.safe, chrome]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: 40 + insets.bottom },
        ]}
      >
        <TouchableOpacity onPress={onBack} style={styles.backLink}>
          <Text style={styles.backLinkText}>← Volver</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{displayName}</Text>
        <Text style={styles.slug}>{name}</Text>

        {sprite ? (
          <Image
            source={{ uri: sprite }}
            style={[styles.art, { resizeMode: 'contain' }]}
          />
        ) : null}

        <View style={styles.badges}>
          {types.map((t) => (
            <View key={t} style={styles.badge}>
              <Text style={styles.badgeText}>{typeNameEs(t)}</Text>
            </View>
          ))}
        </View>

        {(flags.legendary || flags.mythical) && (
          <Text style={styles.flags}>
            {[flags.legendary ? 'Legendario' : null, flags.mythical ? 'Mítico' : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}

        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Puntaje competitivo (heurístico)</Text>
          <Text style={styles.totalValue}>{breakdown.total}</Text>
          <Text style={styles.totalHint}>
            Combina ofensiva, bulk, velocidad, defensa de tipos, versatilidad de
            movimientos y una heurística de “metajuego” (no es uso real de ladder).
          </Text>
        </View>

        <View style={styles.grid}>
          <View style={styles.gridItem}>
            <ScoreCard title="Ofensiva" value={breakdown.offensive} />
          </View>
          <View style={styles.gridItem}>
            <ScoreCard title="Defensa / bulk" value={breakdown.bulk} />
          </View>
          <View style={styles.gridItem}>
            <ScoreCard title="Velocidad" value={breakdown.speed} />
          </View>
          <View style={styles.gridItem}>
            <ScoreCard title="Defensa de tipos" value={breakdown.typingDefense} />
          </View>
          <View style={styles.gridItem}>
            <ScoreCard title="Versatilidad" value={breakdown.versatility} />
          </View>
          <View style={styles.gridItem}>
            <ScoreCard
              title="Meta (aprox.)"
              value={breakdown.metaHeuristic}
              hint="Rareza + BST + pool de movs"
            />
          </View>
        </View>

        <Text style={styles.section}>Estadísticas base (BST: {bst})</Text>
        {stats.map((s) => (
          <StatBar key={s.key} statKey={s.key} value={s.value} />
        ))}

        <Text style={styles.section}>Tipos defensivos</Text>
        <Text style={styles.body}>
          Promedio de multiplicador recibido frente a los 18 tipos:{' '}
          <Text style={styles.em}>{breakdown.avgDamageTakenMultiplier}</Text> (menor suele
          implicar mejor defensa global en este modelo).
        </Text>

        <Text style={styles.section}>Peores matchups (tipos ofensivos)</Text>
        {breakdown.worstMatchups.length ? (
          breakdown.worstMatchups.map((line) => (
            <Text key={line} style={styles.line}>
              • {line}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>Sin debilidades ×2 o mayores destacadas.</Text>
        )}

        <Text style={styles.section}>Buenas resistencias</Text>
        {breakdown.bestResistances.length ? (
          breakdown.bestResistances.map((line) => (
            <Text key={line} style={styles.line}>
              • {line}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>Pocas resistencias por debajo de ×1.</Text>
        )}

        <Text style={styles.section}>Habilidades</Text>
        <Text style={styles.body}>{abilities.join(', ') || '—'}</Text>

        <Text style={styles.section}>Movimientos aprendibles</Text>
        {loadingMoves ? (
          <View style={styles.moveLoading}>
            <ActivityIndicator color={colors.accent} size="small" />
            <Text style={styles.muted}>Cargando movimientos…</Text>
          </View>
        ) : moveRows.length ? (
          moveRows.map((m) => (
            <TouchableOpacity
              key={m.slug}
              style={styles.moveRow}
              onPress={() => onOpenMove(m.slug)}
              activeOpacity={0.75}
            >
              <Text style={styles.moveName} numberOfLines={1}>
                {m.label}
              </Text>
              <View style={styles.moveRowRight}>
                <TypeBadge slug={m.typeSlug} label={typeNameEs(m.typeSlug)} size="sm" />
                <Text style={styles.moveChev}>›</Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.body}>—</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    padding: 20,
  },
  backLink: {
    marginBottom: 8,
  },
  backLinkText: {
    color: colors.accent,
    fontSize: 16,
  },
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
  art: {
    width: '100%',
    height: 220,
    marginBottom: 12,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginRight: 8,
    marginBottom: 8,
  },
  badgeText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  flags: {
    color: colors.warning,
    marginBottom: 12,
    fontWeight: '600',
  },
  totalBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 16,
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 13,
  },
  totalValue: {
    fontSize: 42,
    fontWeight: '800',
    color: colors.accent,
    marginVertical: 4,
  },
  totalHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  gridItem: {
    width: '48%',
    marginBottom: 10,
  },
  section: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 10,
  },
  body: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  em: {
    color: colors.text,
    fontWeight: '700',
  },
  line: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 4,
    textTransform: 'capitalize',
  },
  muted: {
    color: colors.textMuted,
    fontSize: 14,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  moveLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  moveName: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    marginRight: 4,
  },
  moveRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  moveChev: { color: colors.textMuted, fontSize: 18 },
});
