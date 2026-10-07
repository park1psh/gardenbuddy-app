import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWeather, weatherIcon, weatherLabel } from '@/hooks/useWeather';
import { createWeatherBriefing } from '@/lib/weatherAdvisor';
import { useGarden } from '@/context/GardenContext';
import { COLORS } from '@/theme';

const weekday = (date: string, index: number) => index === 0 ? '오늘' : index === 1 ? '내일' : new Intl.DateTimeFormat('ko-KR', { weekday: 'short' }).format(new Date(`${date}T12:00:00`));
const hourLabel = (time: string) => time ? `${Number(time.slice(11, 13))}시` : '--시';

export default function WeatherScreen() {
  const weather = useWeather();
  const garden = useGarden();
  const briefing = createWeatherBriefing(weather.daily, garden.crops.map((crop) => crop.name));
  const today = weather.daily[0];
  const tomorrow = weather.daily[1];
  const hourly = weather.hourly.filter((_, index) => index % 3 === 0).slice(0, 8);

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="이전 화면" onPress={() => router.back()} style={styles.back}><Ionicons name="chevron-back" size={21} color={COLORS.ink} /></Pressable>
        <View style={styles.heading}><Text style={styles.eyebrow}>GARDEN WEATHER</Text><Text style={styles.pageTitle}>날씨와 재배 브리핑</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="날씨 새로고침" onPress={weather.refresh} style={styles.refresh}><Ionicons name="refresh" size={17} color={COLORS.greenDark} /></Pressable>
      </View>

      {weather.loading && !weather.daily.length ? <View style={styles.loading}><ActivityIndicator color={COLORS.green} size="large" /><Text style={styles.loadingText}>내 주변 예보를 가져오고 있어요</Text></View> : <>
        <View style={styles.location}><Ionicons name="location" size={14} color={COLORS.green} /><Text style={styles.locationText}>{weather.locationLabel}</Text><View style={styles.liveDot} /><Text style={styles.liveText}>실시간 예보</Text></View>

        <View style={styles.hero}>
          <View style={styles.heroTop}><View><Text style={styles.heroKicker}>오늘의 날씨</Text><Text style={styles.heroCondition}>{weather.code === null ? '정보 없음' : weatherLabel(weather.code)}</Text><Text style={styles.heroLocation}>{weather.message}</Text></View><Ionicons name={weather.icon} size={48} color="#F0A83C" /></View>
          <View style={styles.temperatureRow}><Text style={styles.temperature}>{weather.temperature === null ? '--' : weather.temperature}°</Text><View style={styles.highLow}><Text style={styles.highLowText}>최고 {today?.max ?? '--'}°</Text><Text style={styles.highLowText}>최저 {today?.min ?? '--'}°</Text></View></View>
          <View style={styles.heroStats}><View style={styles.heroStat}><Ionicons name="water-outline" size={15} color="#397DB3" /><Text style={styles.heroStatText}>비 {weather.rainChance ?? '--'}%</Text></View><View style={styles.heroStat}><Ionicons name="cloud-outline" size={15} color={COLORS.green} /><Text style={styles.heroStatText}>습도 {weather.humidity ?? '--'}%</Text></View><View style={styles.heroStat}><Ionicons name="navigate-outline" size={15} color={COLORS.violet} /><Text style={styles.heroStatText}>바람 {weather.windSpeed ?? '--'}km/h</Text></View></View>
        </View>

        <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>시간대별 예보</Text><Text style={styles.sectionSub}>앞으로 24시간 · 3시간 간격</Text></View></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyList}>
          {hourly.map((hour) => <View key={hour.time} style={styles.hourCard}><Text style={styles.hourTime}>{hourLabel(hour.time)}</Text><Ionicons name={weatherIcon(hour.code)} size={20} color={hour.code >= 51 ? '#5799C0' : '#E8A83C'} /><Text style={styles.hourTemp}>{Math.round(hour.temperature)}°</Text><View style={styles.hourRain}><Ionicons name="water" size={10} color="#438FC0" /><Text style={styles.hourRainText}>{hour.rainChance}%</Text></View></View>)}
          {!hourly.length ? <Text style={styles.emptyText}>시간별 예보를 표시할 수 없어요.</Text> : null}
        </ScrollView>

        {tomorrow ? <View style={styles.tomorrowCard}><View style={styles.tomorrowIcon}><Ionicons name={weatherIcon(tomorrow.code)} size={23} color="#397DB3" /></View><View style={styles.tomorrowCopy}><Text style={styles.tomorrowTitle}>내일 · {weatherLabel(tomorrow.code)}</Text><Text style={styles.tomorrowSub}>강수 {tomorrow.rainChance}% · 예상 강수 {tomorrow.precipitationMm.toFixed(1)}mm</Text></View><Text style={styles.tomorrowTemp}>{tomorrow.max}° <Text style={styles.tomorrowLow}>/ {tomorrow.min}°</Text></Text></View> : null}

        <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>이번 주 날씨</Text><Text style={styles.sectionSub}>내 위치 기준 7일 예보</Text></View><Text style={styles.weekBadge}>7 DAYS</Text></View>
        <View style={styles.weekCard}>{weather.daily.map((day, index) => <View key={day.date} style={[styles.dayRow, index === 0 && styles.todayRow]}>
          <View style={styles.dayNameBox}><Text style={styles.dayName}>{weekday(day.date, index)}</Text><Text style={styles.dayDate}>{new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(new Date(`${day.date}T12:00:00`))}</Text></View>
          <Ionicons name={weatherIcon(day.code)} size={20} color={day.code >= 51 ? '#5799C0' : '#E8A83C'} />
          <View style={styles.dayCondition}><Text style={styles.dayConditionText}>{weatherLabel(day.code)}</Text><Text style={styles.dayRain}>비 {day.rainChance}%{day.precipitationMm >= 1 ? ` · ${day.precipitationMm.toFixed(1)}mm` : ''}</Text></View>
          <Text style={styles.dayTemps}>{day.max}° <Text style={styles.dayLow}> {day.min}°</Text></Text>
        </View>)}</View>

        <View style={[styles.aiCard, briefing.level === 'warning' && styles.aiWarning]}>
          <View style={styles.aiHeader}><View style={[styles.aiIcon, briefing.level === 'warning' && styles.aiIconWarning]}><Ionicons name="sparkles" size={17} color={briefing.level === 'warning' ? COLORS.amber : COLORS.violet} /></View><View style={{ flex: 1 }}><Text style={styles.aiKicker}>GARDENBUDDY AI</Text><Text style={styles.aiTitle}>이번 주 텃밭 예보</Text></View><View style={[styles.aiBadge, briefing.level === 'warning' && styles.aiBadgeWarning]}><Text style={[styles.aiBadgeText, briefing.level === 'warning' && styles.aiBadgeTextWarning]}>{briefing.level === 'warning' ? '미리 대비' : '양호'}</Text></View></View>
          <Text style={styles.aiHeadline}>{briefing.title}</Text><Text style={styles.aiSummary}>{briefing.summary}</Text>
          {briefing.tasks.map((task, index) => <View key={`${index}-${task}`} style={styles.aiTask}><View style={styles.taskNumber}><Text style={styles.taskNumberText}>{index + 1}</Text></View><Text style={styles.aiTaskText}>{task}</Text></View>)}
          <Text style={styles.aiFootnote}>기상 예보를 분석해 만든 재배 안내예요. 실제 밭의 흙과 작물 상태도 함께 확인해 주세요.</Text>
        </View>
      </>}
      {weather.error ? <View style={styles.errorCard}><Ionicons name="cloud-offline-outline" size={18} color={COLORS.amber} /><Text style={styles.errorText}>{weather.error}</Text><Pressable accessibilityRole="button" onPress={weather.refresh}><Text style={styles.retry}>다시 시도</Text></Pressable></View> : null}
      <Text style={styles.source}>예보 출처: Open-Meteo · 업데이트 {weather.updatedAt ? new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit' }).format(new Date(weather.updatedAt)) : '대기 중'}</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { paddingHorizontal: 18, paddingBottom: 34 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingBottom: 13 }, back: { width: 37, height: 37, borderRadius: 13, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, heading: { flex: 1 }, eyebrow: { color: COLORS.green, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, pageTitle: { color: COLORS.ink, fontSize: 19, fontWeight: '900', marginTop: 3 }, refresh: { width: 37, height: 37, borderRadius: 13, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: 'white', marginBottom: 10 }, locationText: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#53B477', marginLeft: 3 }, liveText: { color: COLORS.muted, fontSize: 8 },
  hero: { padding: 17, borderRadius: 21, backgroundColor: '#E3F4F4', borderWidth: 1, borderColor: '#D4E9E5' }, heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, heroKicker: { color: COLORS.green, fontSize: 9, fontWeight: '900' }, heroCondition: { color: COLORS.ink, fontSize: 17, fontWeight: '900', marginTop: 4 }, heroLocation: { color: COLORS.muted, fontSize: 9, marginTop: 4 }, temperatureRow: { flexDirection: 'row', alignItems: 'center', marginTop: 7 }, temperature: { color: COLORS.ink, fontSize: 54, lineHeight: 62, fontWeight: '300', letterSpacing: -2 }, highLow: { gap: 4, marginLeft: 11 }, highLowText: { color: COLORS.muted, fontSize: 10, fontWeight: '800' }, heroStats: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#CDE5DF', paddingTop: 11, marginTop: 5 }, heroStat: { flexDirection: 'row', alignItems: 'center', gap: 4 }, heroStatText: { color: COLORS.ink, fontSize: 9, fontWeight: '800' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }, sectionTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '900' }, sectionSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 }, hourlyList: { gap: 8, paddingBottom: 3 }, hourCard: { width: 58, alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 11, backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: COLORS.line }, hourTime: { color: COLORS.muted, fontSize: 8, fontWeight: '800' }, hourTemp: { color: COLORS.ink, fontSize: 13, fontWeight: '900' }, hourRain: { flexDirection: 'row', alignItems: 'center', gap: 2 }, hourRainText: { color: '#438FC0', fontSize: 7, fontWeight: '800' },
  tomorrowCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 16, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, marginTop: 15 }, tomorrowIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: COLORS.sky, alignItems: 'center', justifyContent: 'center' }, tomorrowCopy: { flex: 1 }, tomorrowTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900' }, tomorrowSub: { color: COLORS.muted, fontSize: 8, marginTop: 4 }, tomorrowTemp: { color: COLORS.ink, fontSize: 13, fontWeight: '900' }, tomorrowLow: { color: COLORS.muted, fontSize: 11, fontWeight: '700' }, weekBadge: { color: COLORS.green, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, weekCard: { paddingHorizontal: 12, borderRadius: 17, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, dayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderBottomWidth: 1, borderBottomColor: COLORS.line, paddingVertical: 7 }, todayRow: { backgroundColor: '#F4FAF0', marginHorizontal: -12, paddingHorizontal: 12, borderTopLeftRadius: 16, borderTopRightRadius: 16 }, dayNameBox: { width: 44 }, dayName: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, dayDate: { color: COLORS.muted, fontSize: 7, marginTop: 3 }, dayCondition: { flex: 1 }, dayConditionText: { color: COLORS.ink, fontSize: 9, fontWeight: '800' }, dayRain: { color: '#438FC0', fontSize: 7, marginTop: 3 }, dayTemps: { color: COLORS.ink, fontSize: 10, fontWeight: '900' }, dayLow: { color: COLORS.muted, fontWeight: '700' },
  aiCard: { padding: 15, borderRadius: 19, backgroundColor: COLORS.lavender, marginTop: 17 }, aiWarning: { backgroundColor: '#FFF2DD' }, aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 }, aiIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, aiIconWarning: { backgroundColor: '#FFE5B8' }, aiKicker: { color: COLORS.violet, fontSize: 7, fontWeight: '900', letterSpacing: 1 }, aiTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginTop: 2 }, aiBadge: { backgroundColor: '#E2D8FF', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 }, aiBadgeWarning: { backgroundColor: '#F6D5A4' }, aiBadgeText: { color: COLORS.violet, fontSize: 8, fontWeight: '900' }, aiBadgeTextWarning: { color: '#91570E' }, aiHeadline: { color: COLORS.ink, fontSize: 13, lineHeight: 19, fontWeight: '900', marginTop: 13 }, aiSummary: { color: '#5B566A', fontSize: 9, lineHeight: 15, marginTop: 5 }, aiTask: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 10 }, taskNumber: { width: 18, height: 18, borderRadius: 6, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, taskNumberText: { color: COLORS.violet, fontSize: 8, fontWeight: '900' }, aiTaskText: { flex: 1, color: COLORS.ink, fontSize: 9, lineHeight: 14 }, aiFootnote: { color: COLORS.muted, fontSize: 7, lineHeight: 12, borderTopWidth: 1, borderTopColor: '#DCD3F2', paddingTop: 8, marginTop: 11 },
  loading: { minHeight: 270, alignItems: 'center', justifyContent: 'center', gap: 11 }, loadingText: { color: COLORS.muted, fontSize: 10 }, emptyText: { color: COLORS.muted, fontSize: 9, padding: 12 }, errorCard: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12, backgroundColor: COLORS.amberLight, marginTop: 12 }, errorText: { color: COLORS.ink, flex: 1, fontSize: 8 }, retry: { color: COLORS.greenDark, fontSize: 8, fontWeight: '900' }, source: { color: COLORS.muted, fontSize: 7, textAlign: 'center', marginTop: 14 },
});
