import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { IoniconName } from '@/types';
import { COLORS } from '@/theme';
export function MetricCard({ label, value, unit, icon, tone, onPress }: { label: string; value: string; unit: string; icon: IoniconName; tone: 'blue' | 'green'; onPress?: () => void }) {
  const color = tone === 'blue' ? COLORS.blue : COLORS.green;
  const bg = tone === 'blue' ? COLORS.blueLight : COLORS.greenLight;
  const content = <><View style={[styles.icon, { backgroundColor: bg }]}><Ionicons name={icon} size={18} color={color} /></View><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}<Text style={styles.unit}> {unit}</Text></Text></>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${label} 상세 보기`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>{content}<Text style={styles.detail}>상세 보기 ›</Text></Pressable> : <View style={styles.card}>{content}</View>;
}
const styles = StyleSheet.create({ card: { flex: 1, backgroundColor: 'white', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.line }, pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] }, icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 11 }, label: { color: COLORS.muted, fontSize: 11, fontWeight: '600' }, value: { color: COLORS.ink, fontSize: 20, fontWeight: '800', marginTop: 5 }, unit: { color: COLORS.muted, fontSize: 11, fontWeight: '600' }, detail: { color: COLORS.green, fontSize: 8, fontWeight: '800', marginTop: 8 } });
