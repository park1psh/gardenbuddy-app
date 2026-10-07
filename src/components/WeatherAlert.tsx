import { Alert, Pressable, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '@/theme';
import type { WeatherState } from '@/hooks/useWeather';
export function WeatherAlert({ weather, onDismiss }: { weather: WeatherState; onDismiss?: () => void }) {
  const caution = weather.rainChance !== null && weather.rainChance >= 65 || (weather.temperature ?? 0) >= 33;
  const tint = caution ? COLORS.amber : COLORS.green;
  return <View style={[styles.card, { backgroundColor: caution ? COLORS.amberLight : COLORS.mint }]}>
    <View style={[styles.icon, { backgroundColor: caution ? '#FFE8C2' : COLORS.mint }]}><Ionicons name={weather.icon} size={22} color={tint} /></View>
    <Pressable accessibilityRole="button" accessibilityLabel="기상 정보 자세히 보기" onPress={() => Alert.alert(weather.message, weather.detail)} style={styles.copy}><View style={styles.head}><Text style={styles.title}>{weather.message}</Text><View style={[styles.badge, { backgroundColor: caution ? '#F4D29C' : '#CDEBD8' }]}><Text style={[styles.badgeText, { color: tint }]}>{caution ? '주의' : '실시간'}</Text></View></View><Text style={styles.body}>{weather.detail}</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="기상 알림 닫기" hitSlop={8} onPress={onDismiss ?? (() => Alert.alert(weather.message, weather.detail))} style={styles.dismiss}><Text style={[styles.dismissText, { color: tint }]}>{onDismiss ? '확인' : '보기'}</Text></Pressable>
  </View>;
}
const styles = StyleSheet.create({ card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: RADII.card, backgroundColor: COLORS.amberLight }, icon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE8C2' }, copy: { flex: 1, minHeight: 44, justifyContent: 'center' }, head: { flexDirection: 'row', alignItems: 'center', gap: 7 }, title: { color: '#533C20', fontWeight: '800', fontSize: 12, flexShrink: 1 }, badge: { borderRadius: 7, paddingHorizontal: 6, paddingVertical: 3, backgroundColor: '#F4D29C' }, badgeText: { color: '#845519', fontSize: 8, fontWeight: '800' }, body: { color: '#795E3C', fontSize: 9, marginTop: 5, lineHeight: 14 }, dismiss: { minHeight: 35, justifyContent: 'center', borderRadius: 9, backgroundColor: '#FFFFFFB8', paddingHorizontal: 9 }, dismissText: { fontSize: 8, fontWeight: '900' } });
