import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { POKEMON_TYPES } from '../constants/filters';
import { typeNameEs } from '../utils/i18n';
import { colors } from '../theme/colors';
import { fetchType } from '../api/pokeapi';
import type { NamedAPIResource } from '../types/pokeapi';
import { TypeBadge } from '../components/TypeBadge';

type Props = {
  onBack: () => void;
  onSelectType: (slug: string) => void;
};

type TypeRow = {
  slug: string;
  label: string;
  weak: NamedAPIResource[];
  strong: NamedAPIResource[];
};

function TypeChartRow({
  row,
  onPress,
}: {
  row: TypeRow;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.rowCard} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.rowBody}>
        <View style={styles.rowInner}>
          <View style={[styles.col, styles.colLeft]}>
            {row.weak.length ? (
              row.weak.map((t) => (
                <TypeBadge
                  key={t.name}
                  slug={t.name}
                  label={typeNameEs(t.name)}
                  size="sm"
                />
              ))
            ) : (
              <Text style={styles.emptyChip}>—</Text>
            )}
          </View>

          <Text style={styles.arrow}>→</Text>

          <View style={styles.centerWrap}>
            <TypeBadge slug={row.slug} label={row.label} size="lg" />
          </View>

          <Text style={styles.arrow}>→</Text>

          <View style={[styles.col, styles.colRight]}>
            {row.strong.length ? (
              row.strong.map((t) => (
                <TypeBadge
                  key={t.name}
                  slug={t.name}
                  label={typeNameEs(t.name)}
                  size="sm"
                />
              ))
            ) : (
              <Text style={styles.emptyChip}>—</Text>
            )}
          </View>
        </View>
        <View style={styles.rowStrip}>
          <TypeBadge slug={row.slug} label={row.label} size="md" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function TypeChartScreen({ onBack, onSelectType }: Props) {
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<TypeRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setErr(null);
      try {
        const results = await Promise.all(
          POKEMON_TYPES.map(async (t) => {
            const data = await fetchType(t.slug);
            const d = data.damage_relations;
            return {
              slug: t.slug,
              label: t.label,
              weak: d.double_damage_from,
              strong: d.double_damage_to,
            } satisfies TypeRow;
          })
        );
        if (alive) setRows(results);
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : 'Error al cargar tipos');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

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
      <Text style={styles.title}>Tabla de tipos</Text>
      <Text style={styles.sub}>
        Débil (recibes ×2) → tipo → supereficaz al atacar (×2). Toca una fila para ver resistencias,
        inmunidades y más.
      </Text>

      {!rows && !err ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>Cargando relaciones…</Text>
        </View>
      ) : err ? (
        <Text style={styles.err}>{err}</Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {rows!.map((row) => (
            <TypeChartRow key={row.slug} row={row} onPress={() => onSelectType(row.slug)} />
          ))}
        </ScrollView>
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
    marginBottom: 14,
  },
  scroll: { paddingHorizontal: 12, paddingBottom: 28 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  muted: { color: colors.textMuted, marginTop: 10 },
  err: { color: colors.danger, padding: 20 },
  rowCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 10,
    paddingVertical: 10,
    paddingLeft: 8,
    paddingRight: 4,
  },
  rowBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowStrip: {
    justifyContent: 'center',
    paddingLeft: 6,
    paddingRight: 4,
    alignSelf: 'stretch',
  },
  rowInner: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  col: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minWidth: 72,
  },
  colLeft: {
    justifyContent: 'flex-end',
  },
  colRight: {
    justifyContent: 'flex-start',
  },
  centerWrap: {
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 2,
    marginBottom: 2,
  },
  emptyChip: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
});
