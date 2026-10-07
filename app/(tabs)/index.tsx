import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { WeatherAlert } from '@/components/WeatherAlert';
import { FarmScene } from '@/components/FarmScene';
import { MetricCard } from '@/components/MetricCard';
import { EnvironmentChart } from '@/components/EnvironmentChart';
import { SectionTitle } from '@/components/SectionTitle';
import { COLORS } from '@/theme';
import { useGarden } from '@/context/GardenContext';
import { useWeather } from '@/hooks/useWeather';
import { useAuth } from '@/context/AuthContext';

export default function HomeScreen() {
  const garden = useGarden();
  const weather = useWeather();
  const { user } = useAuth();
  const [taskModal, setTaskModal] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [showWeatherAlert, setShowWeatherAlert] = useState(true);
  const today = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  const completed = garden.tasks.filter((task) => task.done).length;
  const recentEntries = garden.entries.slice(0, 3);

  const saveTask = () => {
    if (!taskName.trim()) return;
    garden.addTask(taskName, '텃밭 전체');
    setTaskName('');
    setTaskModal(false);
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.brandRow}>
        <View style={styles.brandMark}><Ionicons name="leaf" size={17} color="white" /></View>
        <Text style={styles.brand}>GardenBuddy</Text>
        <View style={{ flex: 1 }} />
        <View style={styles.datePill}><Text style={styles.dateText}>{today}</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="커뮤니티와 내 계정 열기" hitSlop={8} onPress={() => router.push('/community')} style={styles.profileButton}><Ionicons name="person" size={16} color={COLORS.greenDark} /></Pressable>
      </View>
      <View style={styles.greetingRow}><View><Text style={styles.greeting}>좋은 하루예요, {user?.email?.split('@')[0] || '가드너'}님</Text><Text style={styles.headline}>오늘도 텃밭이 자라고 있어요 <Text>🌱</Text></Text></View><View style={styles.weatherMini}><Ionicons name={weather.icon} size={16} color="#E8A83C" /><Text style={styles.weatherMiniText}>{weather.temperature === null ? '--°' : `${weather.temperature}°`}</Text></View></View>

      <View style={styles.sectionHead}><View><Text style={styles.sectionKicker}>VIRTUAL FARM</Text><Text style={styles.sectionTitle}>나의 텃밭</Text></View><Pressable accessibilityRole="button" onPress={() => router.push('/farm')} style={styles.viewFarm}><Text style={styles.viewFarmText}>밭 전체 보기</Text><Ionicons name="arrow-forward" size={13} color={COLORS.greenDark} /></Pressable></View>
      <FarmScene crops={garden.crops} maxCrops={3} onCropPress={(cropId) => router.push({ pathname: '/farm', params: { cropId } })} onAddPress={() => router.push('/farm')} />

      {showWeatherAlert ? <View style={styles.alertWrap}><WeatherAlert weather={weather} onDismiss={() => setShowWeatherAlert(false)} /></View> : <Pressable accessibilityRole="button" onPress={() => setShowWeatherAlert(true)} style={styles.showAlert}><Ionicons name="cloudy-outline" size={15} color={COLORS.greenDark} /><Text style={styles.showAlertText}>기상 알림 다시 보기</Text></Pressable>}

      <View style={styles.recapSection}><View style={styles.recapHeading}><View><Text style={styles.recapKicker}>GARDEN TIMELINE</Text><Text style={styles.recapTitle}>사진으로 보는 성장 기록</Text></View><Pressable accessibilityRole="button" onPress={() => router.push('/diary')} style={styles.moreButton}><Text style={styles.moreText}>모두 보기</Text><Ionicons name="chevron-forward" size={13} color={COLORS.green} /></Pressable></View>
        <Pressable accessibilityRole="button" accessibilityLabel="성장 일기 열기" onPress={() => router.push('/diary')} style={styles.recapCard}>
          {recentEntries.length ? <View style={styles.recapPhotos}>{recentEntries.map((entry) => <Image key={entry.id} source={{ uri: entry.imageUri }} style={styles.recapPhoto} resizeMode="cover" />)}</View> : <View style={styles.recapPlaceholder}><Text style={{ fontSize: 31 }}>📷</Text><Text style={styles.recapPlaceholderText}>첫 성장 사진을 남겨보세요</Text></View>}
          <View style={styles.recapOverlay}><View style={styles.playButton}><Ionicons name="play" size={15} color={COLORS.greenDark} /></View><View style={{ flex: 1 }}><Text style={styles.recapOverlayTitle}>이번 주 텃밭 기록</Text><Text style={styles.recapOverlaySub}>성장 사진 {garden.entries.length}장 · 눌러서 일기 보기</Text></View><Ionicons name="arrow-forward-circle" size={25} color="white" /></View>
        </Pressable>
      </View>

      <View style={styles.section}><SectionTitle title="오늘의 환경" action="수치 자세히 보기" onAction={() => router.push('/environment')} /><View style={styles.metrics}><MetricCard label="토양 수분" value="62" unit="% · 예시" icon="water" tone="blue" onPress={() => router.push('/environment')} /><MetricCard label="기온" value={weather.temperature === null ? '--' : `${weather.temperature}`} unit="°C" icon="thermometer" tone="green" onPress={() => router.push('/environment')} /><MetricCard label="습도" value={weather.humidity === null ? '--' : `${weather.humidity}`} unit="%" icon="cloud" tone="blue" onPress={() => router.push('/environment')} /></View></View>
      <View style={styles.section}><EnvironmentChart weather={weather} onPress={() => router.push('/weather')} /></View>
      <View style={styles.taskHead}><SectionTitle title={`오늘 할 일 ${completed}/${garden.tasks.length}`} action="＋ 할 일 추가" onAction={() => setTaskModal(true)} /></View>
      {garden.tasks.map((task) => <Pressable key={task.id} accessibilityRole="button" hitSlop={3} onPress={() => garden.toggleTask(task.id)} style={styles.task}><View style={[styles.check, task.done && styles.checked]}>{task.done ? <Ionicons name="checkmark" size={13} color="white" /> : null}</View><View style={{ flex: 1 }}><Text style={[styles.taskTitle, task.done && styles.doneText]}>{task.title}</Text><Text style={styles.taskBody}>{task.cropName}</Text></View><Ionicons name="chevron-forward" size={17} color={COLORS.muted} /></Pressable>)}
    </ScrollView>

    <Modal transparent visible={taskModal} animationType="fade" onRequestClose={() => setTaskModal(false)}>
      <View style={styles.modalShade}><View style={styles.modal}><Text style={styles.modalTitle}>오늘 할 일 추가</Text><TextInput value={taskName} onChangeText={setTaskName} placeholder="예: 상추에 물주기" style={styles.taskInput} returnKeyType="done" onSubmitEditing={saveTask} /><View style={styles.modalButtons}><Pressable accessibilityRole="button" onPress={() => setTaskModal(false)} style={styles.cancel}><Text style={styles.cancelText}>취소</Text></Pressable><Pressable accessibilityRole="button" onPress={saveTask} style={styles.save}><Text style={styles.saveText}>추가하기</Text></Pressable></View></View></View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { paddingHorizontal: 18, paddingBottom: 29 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 7, paddingBottom: 14 }, brandMark: { width: 27, height: 27, borderRadius: 10, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }, brand: { color: COLORS.greenDark, fontSize: 14, fontWeight: '900', letterSpacing: -0.4 }, datePill: { backgroundColor: '#EAF3E5', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 }, dateText: { color: COLORS.greenDark, fontSize: 8, fontWeight: '800' }, profileButton: { width: 31, height: 31, borderRadius: 11, backgroundColor: COLORS.lime, alignItems: 'center', justifyContent: 'center' },
  greetingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }, greeting: { color: COLORS.muted, fontSize: 10, fontWeight: '700' }, headline: { color: COLORS.ink, fontSize: 17, fontWeight: '900', marginTop: 4 }, weatherMini: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: 'white', borderRadius: 11 }, weatherMiniText: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }, sectionKicker: { color: COLORS.green, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, sectionTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900', marginTop: 2 }, viewFarm: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 9, borderRadius: 10, backgroundColor: COLORS.greenLight }, viewFarmText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '900' }, alertWrap: { marginTop: 12 }, showAlert: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, backgroundColor: COLORS.greenLight, borderRadius: 11, marginTop: 12 }, showAlertText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '800' },
  recapSection: { marginTop: 22 }, recapHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }, recapKicker: { color: COLORS.violet, fontSize: 8, letterSpacing: 1, fontWeight: '900' }, recapTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '900', marginTop: 3 }, moreButton: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 35, paddingHorizontal: 6 }, moreText: { color: COLORS.green, fontSize: 9, fontWeight: '800' }, recapCard: { height: 142, borderRadius: 18, overflow: 'hidden', backgroundColor: '#244C38' }, recapPhotos: { flex: 1, flexDirection: 'row', gap: 2 }, recapPhoto: { flex: 1, height: '100%', backgroundColor: COLORS.mint }, recapPlaceholder: { flex: 1, backgroundColor: '#CBE7C0', alignItems: 'center', justifyContent: 'center', gap: 4 }, recapPlaceholderText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '800' }, recapOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 53, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, backgroundColor: '#173525D9' }, playButton: { width: 29, height: 29, borderRadius: 11, backgroundColor: '#F6FFE9', alignItems: 'center', justifyContent: 'center' }, recapOverlayTitle: { color: 'white', fontSize: 10, fontWeight: '900' }, recapOverlaySub: { color: '#D6E6D6', fontSize: 8, marginTop: 3 },
  section: { marginTop: 22 }, metrics: { flexDirection: 'row', gap: 8 }, taskHead: { marginTop: 22 }, task: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, minHeight: 58, marginBottom: 8, borderRadius: 15, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, check: { width: 23, height: 23, borderRadius: 8, borderWidth: 1.5, borderColor: '#C8D5C8', alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: COLORS.green, borderColor: COLORS.green }, taskTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '800' }, doneText: { color: COLORS.muted, textDecorationLine: 'line-through' }, taskBody: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  modalShade: { flex: 1, backgroundColor: 'rgba(22,38,25,0.4)', justifyContent: 'center', padding: 24 }, modal: { backgroundColor: 'white', borderRadius: 22, padding: 19 }, modalTitle: { fontSize: 17, fontWeight: '900', color: COLORS.ink, marginBottom: 13 }, taskInput: { minHeight: 48, paddingHorizontal: 13, borderRadius: 13, backgroundColor: COLORS.canvas, color: COLORS.ink }, modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 16 }, cancel: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16 }, cancelText: { color: COLORS.muted, fontWeight: '700' }, save: { backgroundColor: COLORS.green, borderRadius: 11, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }, saveText: { color: 'white', fontWeight: '900' },
});
