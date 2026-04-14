import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

type Props = {
  onPokedex: () => void;
  onBest: () => void;
  onTypes: () => void;
  onMoves: () => void;
};

const CARD_DATA: {
  key: 'pokedex' | 'best' | 'types' | 'moves';
  icon: string;
  title: string;
  desc: string;
  onPress: (p: Props) => () => void;
}[] = [
  {
    key: 'pokedex',
    icon: '📖',
    title: 'Pokédex',
    desc: 'Buscar Pokémon, filtros por generación, tipo, hábitat y más.',
    onPress: (p) => p.onPokedex,
  },
  {
    key: 'best',
    icon: '🏆',
    title: 'Mejores Pokémon',
    desc: 'Ranking aproximado según stats, tipos y versatilidad (heurístico).',
    onPress: (p) => p.onBest,
  },
  {
    key: 'types',
    icon: '⚔️',
    title: 'Tabla de tipos',
    desc: 'Debilidades, resistencias e inmunidades de cada tipo.',
    onPress: (p) => p.onTypes,
  },
  {
    key: 'moves',
    icon: '✨',
    title: 'Ataques',
    desc: 'Movimientos, tipo, efecto y Pokémon que los aprenden.',
    onPress: (p) => p.onMoves,
  },
];

export function MenuScreen({ onPokedex, onBest, onTypes, onMoves }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  /** Dos columnas (rejilla) en web ancho para 4 tarjetas */
  const useTwoCol = isWeb && width >= 680;

  const props = { onPokedex, onBest, onTypes, onMoves };

  return (
    <ScrollView
      style={[styles.safe, { paddingTop: insets.top }]}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#1a3a5c', '#122a42', colors.bg]}
        locations={[0, 0.55, 1]}
        style={[styles.hero, isWeb && styles.heroWeb]}
      >
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>POKÉAPI</Text>
        </View>
        <Text style={styles.logo}>PokéMeta</Text>
        <Text style={styles.tagline}>
          Análisis competitivo, Pokédex y tabla de tipos con datos en tiempo real.
        </Text>
        <View style={styles.pills}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>1025+ especies</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Filtros avanzados</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Tipos y matchups</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={[styles.cardsSection, isWeb && styles.cardsSectionWeb]}>
        <Text style={styles.sectionLabel}>Elegí un modo</Text>
        <View style={[styles.cardsWrap, useTwoCol && styles.cardsGrid2]}>
          {CARD_DATA.map((c) => (
            <TouchableOpacity
              key={c.key}
              style={[styles.card, isWeb && styles.cardWeb, useTwoCol && styles.cardHalf]}
              onPress={c.onPress(props)}
              activeOpacity={0.88}
            >
              <Text style={styles.cardIcon}>{c.icon}</Text>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.cardDesc}>{c.desc}</Text>
              <Text style={styles.cardCta}>Abrir →</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerLine}>Datos de pokeapi.co · Proyecto educativo</Text>
        <Text style={styles.footerHint}>
          En pantalla grande el contenido se centra para leer más cómodo.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 0,
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    marginBottom: 8,
  },
  heroWeb: {
    paddingTop: 36,
    paddingBottom: 40,
    paddingHorizontal: 28,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginHorizontal: 12,
    marginTop: 8,
    overflow: 'hidden',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.45)',
  },
  heroBadgeText: {
    color: '#93c5fd',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  logo: {
    fontSize: Platform.OS === 'web' ? 40 : 32,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: 12,
    fontSize: Platform.OS === 'web' ? 17 : 15,
    lineHeight: 24,
    color: colors.textMuted,
    maxWidth: 560,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
    gap: 8,
  },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  pillText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  cardsSection: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  cardsSectionWeb: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 14,
  },
  cardsWrap: {
    gap: 14,
  },
  cardsGrid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
  },
  cardHalf: {
    width: '48%',
    minWidth: 0,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardWeb: {
    ...Platform.select({
      web: {
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.45)',
      },
      default: {},
    }),
  },
  cardIcon: {
    fontSize: 30,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
    marginBottom: 12,
  },
  cardCta: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
  },
  footer: {
    marginTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 8,
    alignItems: 'center',
  },
  footerLine: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  footerHint: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 11,
    opacity: 0.85,
    textAlign: 'center',
    maxWidth: 400,
  },
});
