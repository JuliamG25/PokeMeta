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
import type { NamedAPIResource } from '../types/pokeapi';
import { fetchType } from '../api/pokeapi';
import { typeNameEs } from '../utils/i18n';
import { colors } from '../theme/colors';
import { TypeMatchupRadarChart } from '../components/TypeMatchupRadarChart';

type Props = {
  slug: string;
  onBack: () => void;
};

function formatTypeList(items: NamedAPIResource[]): string {
  if (!items.length) return '—';
  return items.map((t) => typeNameEs(t.name)).join(', ');
}

export function TypeDetailScreen({ slug, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [labelEs, setLabelEs] = useState('');

  const [defWeak, setDefWeak] = useState<NamedAPIResource[]>([]);
  const [defRes, setDefRes] = useState<NamedAPIResource[]>([]);
  const [defImm, setDefImm] = useState<NamedAPIResource[]>([]);
  const [atkSe, setAtkSe] = useState<NamedAPIResource[]>([]);
  const [atkNve, setAtkNve] = useState<NamedAPIResource[]>([]);
  const [atkImm, setAtkImm] = useState<NamedAPIResource[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const t = await fetchType(slug);
        if (!alive) return;
        const d = t.damage_relations;
        setLabelEs(typeNameEs(t.name));
        setDefWeak(d.double_damage_from);
        setDefRes(d.half_damage_from);
        setDefImm(d.no_damage_from);
        setAtkSe(d.double_damage_to);
        setAtkNve(d.half_damage_to);
        setAtkImm(d.no_damage_to);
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
          <Text style={styles.back}>← Tipos</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>Cargando tipo…</Text>
        </View>
      ) : err ? (
        <Text style={styles.err}>{err}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>{labelEs}</Text>
          <Text style={styles.slug}>{slug}</Text>

          <TypeMatchupRadarChart
            counts={{
              defWeak: defWeak.length,
              defRes: defRes.length,
              defImm: defImm.length,
              atkSe: atkSe.length,
              atkNve: atkNve.length,
              atkImm: atkImm.length,
            }}
          />

          <Text style={styles.section}>Al defender (recibes ataques)</Text>
          <Text style={styles.hint}>
            Tipos de movimiento que te hacen más daño, menos daño, o no te afectan.
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Débil (×2 daño recibido)</Text>
            <Text style={styles.cardBody}>{formatTypeList(defWeak)}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Resiste (×0.5 daño recibido)</Text>
            <Text style={styles.cardBody}>{formatTypeList(defRes)}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Inmune (×0 daño recibido)</Text>
            <Text style={styles.cardBody}>{formatTypeList(defImm)}</Text>
          </View>

          <Text style={styles.section}>Al atacar (movimientos de este tipo)</Text>
          <Text style={styles.hint}>
            Contra qué tipos de Pokémon tus movimientos de {labelEs} son muy eficaces, poco
            eficaces o sin efecto.
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>Supereficaz (×2)</Text>
            <Text style={styles.cardBody}>{formatTypeList(atkSe)}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Poco eficaz (×0.5)</Text>
            <Text style={styles.cardBody}>{formatTypeList(atkNve)}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Sin efecto (×0)</Text>
            <Text style={styles.cardBody}>{formatTypeList(atkImm)}</Text>
          </View>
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  muted: { color: colors.textMuted, marginTop: 10 },
  err: { color: colors.danger, padding: 20 },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  slug: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 20,
    textTransform: 'capitalize',
  },
  section: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 6,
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
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardLabel: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardBody: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
});
