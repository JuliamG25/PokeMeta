import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  title: string;
  value: number;
  hint?: string;
};

export function ScoreCard({ title, value, hint }: Props) {
  const hue =
    value >= 70 ? colors.success : value >= 45 ? colors.warning : colors.danger;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.value, { color: hue }]}>{value}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    flex: 1,
  },
  title: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
  },
  hint: {
    marginTop: 6,
    fontSize: 11,
    color: colors.textMuted,
  },
});
