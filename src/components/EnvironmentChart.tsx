import { ActivityIndicator, Pressable, View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { COLORS } from '@/theme';
import type { WeatherState } from '@/hooks/useWeather';

export function EnvironmentChart({ weather, onPress }: { weather: WeatherState; onPress: () => void }) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, width - 76);
  const chartHours = weather.hourly.filter((_, index) => index % 4 === 0).slice(0, 6);
  const insight = weather.rainChance !== null && weather.rainChance >= 65
    ? `비 올 가능성이 ${weather.rainChance}%예요. 밭 배수와 지지대를 미리 살펴보세요.`
    : (weather.temperature ?? 0) >= 33
      ? '한낮 더위에 대비해 오전에 물을 주고 차광 상태를 확인해 주세요.'
      : `현재 습도 ${weather.humidity ?? '--'}% · 시간별 기온을 보고 작업 시간을 정해 보세요.`;

  return <Pressable accessibilityRole="button" accessibilityLabel="내일과 이번 주 날씨 예보 보기" onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={styles.header}><View><Text style={styles.title}>농장 환경 추이</Text><Text style={styles.caption}>내 위치 기준 실제 시간별 기온 예보</Text></View><View style={styles.openButton}><Ionicons name="arrow-forward" size={14} color={COLORS.greenDark} /></View></View>
    <View style={styles.legend}><View style={styles.dot} /><Text style={styles.legendText}>기온 · °C</Text><Text style={styles.tapHint}>눌러서 주간 예보 보기</Text></View>
    {weather.loading && !chartHours.length ? <View style={styles.loading}><ActivityIndicator color={COLORS.green} /><Text style={styles.loadingText}>예보를 불러오는 중</Text></View> : chartHours.length ? <LineChart
      data={{ labels: chartHours.map((hour) => hour.time.slice(11, 13) ? `${hour.time.slice(11, 13)}시` : ''), datasets: [{ data: chartHours.map((hour) => Math.round(hour.temperature)), color: () => COLORS.green, strokeWidth: 3 }] }}
      width={chartWidth} height={166} yAxisSuffix="°" yAxisInterval={1}
      chartConfig={{ backgroundColor: '#FFFFFF', backgroundGradientFrom: '#FFFFFF', backgroundGradientTo: '#FFFFFF', decimalPlaces: 0, color: (opacity = 1) => `rgba(39, 131, 79, ${opacity})`, labelColor: () => COLORS.muted, propsForBackgroundLines: { stroke: '#EEF1EC', strokeDasharray: '4 5' }, propsForDots: { r: '4', strokeWidth: '2', stroke: '#FFFFFF' }, propsForLabels: { fontSize: 9 } }}
      bezier withShadow={false} withInnerLines withOuterLines={false} style={styles.chart}
    /> : <View style={styles.empty}><Text style={styles.emptyText}>시간별 예보를 불러오지 못했어요.</Text><Text style={styles.emptyHint}>카드를 누르면 날씨 화면에서 다시 시도할 수 있어요.</Text></View>}
    <View style={styles.insight}><Text style={styles.insightIcon}>✦</Text><Text style={styles.insightText}>{insight}</Text></View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { paddingTop: 17, paddingBottom: 13, borderRadius: 22, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, overflow: 'hidden' }, pressed: { opacity: 0.85 },
  header: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { fontSize: 15, color: COLORS.ink, fontWeight: '800' }, caption: { marginTop: 4, color: COLORS.muted, fontSize: 9 }, openButton: { width: 29, height: 29, borderRadius: 10, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' },
  legend: { paddingHorizontal: 17, marginTop: 13, flexDirection: 'row', alignItems: 'center' }, dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.green }, legendText: { marginLeft: 5, color: COLORS.muted, fontSize: 9 }, tapHint: { marginLeft: 'auto', color: COLORS.green, fontSize: 8, fontWeight: '800' }, chart: { marginTop: 5, marginLeft: 1, paddingRight: 22 },
  loading: { height: 166, alignItems: 'center', justifyContent: 'center', gap: 7 }, loadingText: { color: COLORS.muted, fontSize: 9 }, empty: { height: 166, alignItems: 'center', justifyContent: 'center', gap: 5 }, emptyText: { color: COLORS.ink, fontSize: 10, fontWeight: '800' }, emptyHint: { color: COLORS.muted, fontSize: 8 },
  insight: { flexDirection: 'row', alignItems: 'center', gap: 7, marginHorizontal: 14, backgroundColor: '#F3F8F2', borderRadius: 11, paddingHorizontal: 10, paddingVertical: 9 }, insightIcon: { color: COLORS.green, fontSize: 13, fontWeight: '800' }, insightText: { flex: 1, color: COLORS.greenDark, fontSize: 9, lineHeight: 14 },
});
