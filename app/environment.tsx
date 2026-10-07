import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeather, weatherLabel } from '@/hooks/useWeather';
import { COLORS } from '@/theme';

const readings = (value: number | null | undefined) => value === null || value === undefined ? '--' : String(value);

export default function EnvironmentScreen() {
  const weather = useWeather();
  const sensorMoisture = 62;
  const tempNote = weather.temperature === null ? '기상 정보를 불러오지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.' : weather.temperature >= 30 ? '고온 시간대에는 잎이 축 처지는지 살펴보세요.' : weather.temperature <= 5 ? '기온이 낮아요. 어린 모종의 보온을 확인하세요.' : '현재 기온은 일반적인 야외 관리 범위예요.';

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}><Pressable accessibilityRole="button" accessibilityLabel="이전 화면" onPress={() => router.back()} style={styles.back}><Ionicons name="chevron-back" size={21} color={COLORS.ink} /></Pressable><View style={{ flex: 1 }}><Text style={styles.eyebrow}>FARM ENVIRONMENT</Text><Text style={styles.title}>오늘의 농장 환경</Text></View><Pressable accessibilityRole="button" accessibilityLabel="날씨 새로고침" onPress={weather.refresh} style={styles.refresh}><Ionicons name="refresh" size={17} color={COLORS.greenDark} /></Pressable></View>

      <View style={styles.locationRow}><Ionicons name="location" size={14} color={COLORS.green} /><Text style={styles.location}>{weather.locationLabel}</Text><View style={{ flex: 1 }} /><Text style={styles.updated}>{weather.updatedAt ? `업데이트 ${new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit' }).format(new Date(weather.updatedAt))}` : '예보 대기 중'}</Text></View>

      {weather.loading && weather.temperature === null ? <View style={styles.loading}><ActivityIndicator color={COLORS.green} /><Text style={styles.loadingText}>현재 환경을 불러오고 있어요</Text></View> : <>
        <View style={styles.currentCard}><View style={styles.currentHead}><View><Text style={styles.currentLabel}>현재 바깥 기온</Text><Text style={styles.currentTemp}>{readings(weather.temperature)}°</Text><Text style={styles.feelsLike}>체감 {readings(weather.feelsLike)}° · {weather.code === null ? '확인 중' : weatherLabel(weather.code)}</Text></View><View style={styles.weatherOrb}><Ionicons name={weather.icon} size={37} color="#E8A83C" /></View></View><Text style={styles.currentDetail}>{weather.message} · {weather.detail}</Text></View>

        <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>현재 대기 환경</Text><Text style={styles.sectionSub}>내 위치 기준 현재 기상값</Text></View><View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>실시간 예보</Text></View></View>
        <View style={styles.readingGrid}>
          <ReadingCard icon="water-outline" label="상대 습도" value={readings(weather.humidity)} unit="%" tone="blue" />
          <ReadingCard icon="rainy-outline" label="현재 강수" value={readings(weather.precipitation)} unit="mm" tone="blue" />
          <ReadingCard icon="umbrella-outline" label="6시간 내 비" value={readings(weather.rainChance)} unit="%" tone="violet" />
          <ReadingCard icon="navigate-outline" label="풍속" value={readings(weather.windSpeed)} unit="km/h" tone="green" />
        </View>

        <View style={styles.sensorCard}>
          <View style={styles.sensorHeader}><View style={styles.sensorIcon}><Ionicons name="leaf" size={19} color={COLORS.green} /></View><View style={{ flex: 1 }}><Text style={styles.sensorTitle}>밭 센서 · 토양 수분</Text><Text style={styles.sensorSub}>센서 연결 전 미리보기 수치</Text></View><View style={styles.previewBadge}><Text style={styles.previewText}>예시값</Text></View></View>
          <View style={styles.moistureRow}><Text style={styles.moistureValue}>{sensorMoisture}<Text style={styles.moistureUnit}>%</Text></Text><Text style={styles.moistureAdvice}>보통 범위 예시</Text></View>
          <View style={styles.moistureTrack}><View style={[styles.moistureFill, { width: `${sensorMoisture}%` }]} /></View>
          <View style={styles.rangeLabels}><Text>건조</Text><Text>적정</Text><Text>과습</Text></View>
          <Text style={styles.sensorNote}>토양 수분은 실제 센서가 연결되어야 측정할 수 있어요. 지금 값은 화면 미리보기용이며 관수 판단에는 사용하지 마세요.</Text>
        </View>

        <View style={styles.tipCard}><View style={styles.tipHead}><View style={styles.tipIcon}><Ionicons name="sparkles" size={16} color={COLORS.violet} /></View><Text style={styles.tipLabel}>오늘의 재배 메모</Text></View><Text style={styles.tipTitle}>{(weather.rainChance ?? 0) >= 65 ? '비 오기 전에 배수 상태를 살펴보세요' : (weather.temperature ?? 0) >= 33 ? '한낮 작업을 줄이고 작물을 관찰해 주세요' : '기상값과 실제 흙 상태를 함께 확인해요'}</Text><Text style={styles.tipBody}>{tempNote} 토양 수분 센서가 없는 경우 손가락으로 흙 속 습도를 확인한 뒤 물을 주세요.</Text></View>
      </>}

      <Pressable accessibilityRole="button" onPress={() => router.push('/weather')} style={styles.forecastButton}><Ionicons name="cloudy-outline" size={17} color="white" /><Text style={styles.forecastButtonText}>내일·이번 주 기상 예보 보기</Text><Ionicons name="arrow-forward" size={15} color="white" /></Pressable>
      {weather.error ? <Text style={styles.error}>{weather.error}</Text> : null}
      <Text style={styles.source}>기상 정보: Open-Meteo · 토양 수분은 센서 미연결 예시값</Text>
    </ScrollView>
  </SafeAreaView>;
}

function ReadingCard({ icon, label, value, unit, tone }: { icon: 'water-outline' | 'rainy-outline' | 'umbrella-outline' | 'navigate-outline'; label: string; value: string; unit: string; tone: 'blue' | 'violet' | 'green' }) {
  const tint = tone === 'blue' ? COLORS.blue : tone === 'violet' ? COLORS.violet : COLORS.green;
  const background = tone === 'blue' ? COLORS.blueLight : tone === 'violet' ? COLORS.lavender : COLORS.greenLight;
  return <View style={styles.readingCard}><View style={[styles.readingIcon, { backgroundColor: background }]}><Ionicons name={icon} size={17} color={tint} /></View><Text style={styles.readingLabel}>{label}</Text><Text style={styles.readingValue}>{value}<Text style={styles.readingUnit}> {unit}</Text></Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { paddingHorizontal: 18, paddingBottom: 32 }, topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingBottom: 11 }, back: { width: 37, height: 37, borderRadius: 13, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, eyebrow: { color: COLORS.green, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, title: { color: COLORS.ink, fontSize: 19, fontWeight: '900', marginTop: 3 }, refresh: { width: 37, height: 37, borderRadius: 13, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 34, alignSelf: 'flex-start', backgroundColor: 'white', borderRadius: 10, marginBottom: 11 }, location: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, updated: { color: COLORS.muted, fontSize: 7 },
  currentCard: { padding: 16, borderRadius: 20, backgroundColor: '#E3F4F4', borderWidth: 1, borderColor: '#D4E9E5' }, currentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, currentLabel: { color: COLORS.green, fontSize: 9, fontWeight: '900' }, currentTemp: { color: COLORS.ink, fontSize: 46, fontWeight: '300', marginTop: 3 }, feelsLike: { color: COLORS.muted, fontSize: 9, marginTop: -2 }, weatherOrb: { width: 66, height: 66, borderRadius: 23, backgroundColor: '#FFFFFFAA', alignItems: 'center', justifyContent: 'center' }, currentDetail: { color: COLORS.greenDark, fontSize: 9, lineHeight: 14, marginTop: 12, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#CDE5DF' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22, marginBottom: 10 }, sectionTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900' }, sectionSub: { color: COLORS.muted, fontSize: 8, marginTop: 3 }, liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 }, liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#53B477' }, liveText: { color: COLORS.green, fontSize: 8, fontWeight: '800' }, readingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, readingCard: { width: '48.5%', minHeight: 100, padding: 12, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, borderRadius: 16 }, readingIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, readingLabel: { color: COLORS.muted, fontSize: 8, fontWeight: '700', marginTop: 8 }, readingValue: { color: COLORS.ink, fontSize: 18, fontWeight: '900', marginTop: 2 }, readingUnit: { color: COLORS.muted, fontSize: 9, fontWeight: '700' },
  sensorCard: { padding: 15, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, borderRadius: 18, marginTop: 15 }, sensorHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 }, sensorIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, sensorTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900' }, sensorSub: { color: COLORS.muted, fontSize: 8, marginTop: 3 }, previewBadge: { backgroundColor: COLORS.amberLight, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7 }, previewText: { color: COLORS.amber, fontSize: 7, fontWeight: '900' }, moistureRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 14 }, moistureValue: { color: COLORS.blue, fontSize: 28, fontWeight: '900' }, moistureUnit: { fontSize: 14 }, moistureAdvice: { color: COLORS.greenDark, fontSize: 8, fontWeight: '800' }, moistureTrack: { height: 9, borderRadius: 5, backgroundColor: '#EDF1EC', overflow: 'hidden', marginTop: 7 }, moistureFill: { height: '100%', backgroundColor: '#71B9DC', borderRadius: 5 }, rangeLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }, sensorNote: { color: COLORS.muted, fontSize: 8, lineHeight: 13, marginTop: 10 },
  tipCard: { padding: 14, borderRadius: 17, backgroundColor: COLORS.lavender, marginTop: 13 }, tipHead: { flexDirection: 'row', alignItems: 'center', gap: 7 }, tipIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, tipLabel: { color: COLORS.violet, fontSize: 8, fontWeight: '900' }, tipTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginTop: 9 }, tipBody: { color: '#5E586E', fontSize: 8, lineHeight: 13, marginTop: 5 }, forecastButton: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: COLORS.green, marginTop: 17 }, forecastButtonText: { color: 'white', fontSize: 10, fontWeight: '900' }, error: { color: COLORS.amber, fontSize: 8, textAlign: 'center', marginTop: 8 }, source: { color: COLORS.muted, fontSize: 7, textAlign: 'center', marginTop: 12 }, loading: { minHeight: 190, alignItems: 'center', justifyContent: 'center', gap: 8 }, loadingText: { color: COLORS.muted, fontSize: 9 },
});
