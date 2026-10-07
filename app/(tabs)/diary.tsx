import { useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/theme';
import { useGarden } from '@/context/GardenContext';

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const weekdayLabels = ['일', '월', '화', '수', '목', '금', '토'];

export default function DiaryScreen() {
  const garden = useGarden();
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey(today));
  const [modal, setModal] = useState(false);
  const [image, setImage] = useState('');
  const [title, setTitle] = useState('');
  const [cropName, setCropName] = useState('');
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const monthLength = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarDays: (number | null)[] = [...Array.from({ length: firstWeekday }, () => null), ...Array.from({ length: monthLength }, (_, index) => index + 1)];
  const entryDays = useMemo(() => new Set(garden.entries.map((entry) => dateKey(new Date(entry.createdAt)))), [garden.entries]);
  const selectedEntries = garden.entries.filter((entry) => dateKey(new Date(entry.createdAt)) === selectedDate);
  const selectedLabel = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${selectedDate}T12:00:00`));
  const monthLabel = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' }).format(month);

  const changeMonth = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setSelectedDate(dateKey(next));
  };
  const choosePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { Alert.alert('사진 권한이 필요해요', '성장 사진을 선택하려면 사진 보관함 접근을 허용해 주세요.'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.82 });
      if (!result.canceled) setImage(result.assets[0].uri);
    } catch {
      Alert.alert('사진을 열지 못했어요', '잠시 후 다시 선택해 주세요.');
    }
  };
  const openComposer = () => { setImage(''); setTitle(''); setCropName(''); setModal(true); };
  const save = () => {
    if (!image) { Alert.alert('사진을 선택해 주세요.'); return; }
    garden.addEntry(title.trim() || '오늘의 성장 기록', cropName || garden.crops[0]?.name || '텃밭', image);
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(dateKey(now));
    setImage(''); setTitle(''); setCropName(''); setModal(false);
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.brandRow}><View style={styles.brandIcon}><Ionicons name="leaf" size={16} color="white" /></View><Text style={styles.brand}>GardenBuddy</Text><View style={{ flex: 1 }} /><Text style={styles.recordCount}>기록 {garden.entries.length}개</Text></View>
      <Text style={styles.eyebrow}>GROWTH DIARY · 성장 일기</Text><Text style={styles.title}>작물의 하루를 기록해요</Text><Text style={styles.sub}>사진으로 모아보는 나만의 텃밭 타임라인</Text>

      <View style={styles.calendarCard}>
        <View style={styles.monthHeader}><Pressable accessibilityRole="button" accessibilityLabel="이전 달" hitSlop={10} onPress={() => changeMonth(-1)} style={styles.monthArrow}><Ionicons name="chevron-back" size={17} color={COLORS.greenDark} /></Pressable><View style={styles.monthCopy}><Text style={styles.monthText}>{monthLabel}</Text><Text style={styles.monthSub}>사진을 남긴 날짜를 눌러보세요</Text></View><Pressable accessibilityRole="button" accessibilityLabel="다음 달" hitSlop={10} onPress={() => changeMonth(1)} style={styles.monthArrow}><Ionicons name="chevron-forward" size={17} color={COLORS.greenDark} /></Pressable></View>
        <View style={styles.weekRow}>{weekdayLabels.map((day, index) => <Text key={day} style={[styles.weekday, index === 0 && styles.sunday, index === 6 && styles.saturday]}>{day}</Text>)}</View>
        <View style={styles.calendarGrid}>{calendarDays.map((day, index) => {
          if (day === null) return <View key={`blank-${index}`} style={styles.dayCell} />;
          const dayDate = new Date(month.getFullYear(), month.getMonth(), day);
          const key = dateKey(dayDate);
          const active = key === selectedDate;
          const hasEntry = entryDays.has(key);
          const isToday = key === dateKey(today);
          return <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${month.getMonth() + 1}월 ${day}일${hasEntry ? ', 사진 기록 있음' : ''}`} onPress={() => setSelectedDate(key)} style={[styles.dayCell, active && styles.dayCellActive]}>
            <Text style={[styles.dayNumber, index % 7 === 0 && styles.sunday, index % 7 === 6 && styles.saturday, active && styles.dayNumberActive, isToday && !active && styles.todayNumber]}>{day}</Text>
            <View style={[styles.dayDot, hasEntry && styles.dayDotOn]} />
          </Pressable>;
        })}</View>
        <View style={styles.calendarLegend}><View style={styles.legendDot} /><Text style={styles.legendText}>사진 기록</Text><View style={styles.todayRing}><Text style={styles.todayRingText}>오늘</Text></View></View>
      </View>

      <View style={styles.dayHeader}><View><Text style={styles.selectedDate}>{selectedLabel}</Text><Text style={styles.selectedSub}>{selectedEntries.length ? `이날의 성장 기록 ${selectedEntries.length}개` : '아직 이 날짜의 사진이 없어요'}</Text></View><Pressable accessibilityRole="button" onPress={openComposer} style={styles.addButton}><Ionicons name="camera" size={15} color="white" /><Text style={styles.addText}>기록 추가</Text></Pressable></View>
      {selectedEntries.length ? selectedEntries.map((entry) => <View key={entry.id} style={styles.entryCard}>
        <Image source={{ uri: entry.imageUri }} style={styles.entryPhoto} resizeMode="cover" />
        <View style={styles.entryDetails}><View style={styles.cropTag}><Ionicons name="leaf-outline" size={12} color={COLORS.green} /><Text style={styles.cropTagText}>{entry.cropName}</Text></View><Text style={styles.entryTitle}>{entry.title}</Text><Text style={styles.entryTime}>{new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }).format(new Date(entry.createdAt))} 기록</Text></View>
      </View>) : <View style={styles.emptyDay}><View style={styles.emptyIcon}><Ionicons name="images-outline" size={24} color={COLORS.violet} /></View><Text style={styles.emptyTitle}>오늘의 작물을 사진으로 남겨보세요</Text><Text style={styles.emptyText}>사진과 메모가 쌓이면 계절별 생육 변화를 한눈에 비교할 수 있어요.</Text><Pressable accessibilityRole="button" onPress={openComposer} style={styles.emptyButton}><Ionicons name="add" size={15} color="white" /><Text style={styles.emptyButtonText}>성장 사진 추가</Text></Pressable></View>}

      <View style={styles.timelineHeader}><View><Text style={styles.timelineTitle}>최근 성장 타임라인</Text><Text style={styles.timelineSub}>작물의 변화를 사진으로 모아봤어요</Text></View><Text style={styles.timelineCount}>{garden.entries.length}장</Text></View>
      {garden.entries.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timelineStrip}>{garden.entries.map((entry) => <Pressable key={entry.id} accessibilityRole="button" onPress={() => { setSelectedDate(dateKey(new Date(entry.createdAt))); setMonth(new Date(new Date(entry.createdAt).getFullYear(), new Date(entry.createdAt).getMonth(), 1)); }} style={styles.timelineItem}><Image source={{ uri: entry.imageUri }} style={styles.timelinePhoto} resizeMode="cover" /><Text numberOfLines={1} style={styles.timelineCrop}>{entry.cropName}</Text><Text style={styles.timelineDate}>{new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(new Date(entry.createdAt))}</Text></Pressable>)}</ScrollView> : <View style={styles.timelineEmpty}><Text style={styles.timelineEmptyText}>사진을 추가하면 타임라인이 여기에 쌓여요.</Text></View>}
    </ScrollView>

    <Modal transparent visible={modal} animationType="slide" onRequestClose={() => setModal(false)}>
      <View style={styles.shade}><View style={styles.sheet}><View style={styles.sheetHandle} /><View style={styles.sheetHeader}><Text style={styles.modalTitle}>오늘의 성장 기록 📸</Text><Pressable accessibilityRole="button" hitSlop={10} onPress={() => setModal(false)}><Ionicons name="close" size={21} color={COLORS.ink} /></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
          <Pressable accessibilityRole="button" onPress={choosePhoto} style={styles.photoPicker}>{image ? <Image source={{ uri: image }} style={styles.selectedPhoto} resizeMode="cover" /> : <><View style={styles.camera}><Ionicons name="camera" size={25} color={COLORS.green} /></View><Text style={styles.pickText}>사진 보관함에서 선택</Text></>}</Pressable>
          <Text style={styles.label}>어떤 작물인가요?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cropChoices}>{garden.crops.map((crop) => <Pressable key={crop.id} accessibilityRole="button" onPress={() => setCropName(crop.name)} style={[styles.cropChip, cropName === crop.name && styles.cropChipOn]}><Text style={[styles.cropChipText, cropName === crop.name && styles.cropChipTextOn]}>{crop.name}</Text></Pressable>)}</ScrollView>
          <Text style={styles.label}>오늘의 메모</Text><TextInput value={title} onChangeText={setTitle} placeholder="예: 새 잎이 나왔어요" style={styles.input} maxLength={120} returnKeyType="done" />
          <View style={styles.modalActions}><Pressable accessibilityRole="button" onPress={() => setModal(false)} style={styles.cancel}><Text style={styles.cancelText}>취소</Text></Pressable><Pressable accessibilityRole="button" onPress={save} style={styles.save}><Text style={styles.saveText}>기록 저장</Text></Pressable></View>
        </ScrollView>
      </View></View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { padding: 18, paddingBottom: 32 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 7, paddingBottom: 16 }, brandIcon: { width: 27, height: 27, borderRadius: 10, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }, brand: { color: COLORS.greenDark, fontSize: 14, fontWeight: '900' }, recordCount: { color: COLORS.greenDark, backgroundColor: COLORS.greenLight, overflow: 'hidden', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6, fontSize: 9, fontWeight: '800' }, eyebrow: { color: COLORS.violet, fontWeight: '900', fontSize: 8, letterSpacing: 1.1, marginTop: 2 }, title: { color: COLORS.ink, fontSize: 23, fontWeight: '900', marginTop: 4 }, sub: { color: COLORS.muted, fontSize: 10, marginTop: 4, marginBottom: 15 },
  calendarCard: { padding: 15, backgroundColor: 'white', borderRadius: 20, borderWidth: 1, borderColor: COLORS.line }, monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, monthArrow: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, monthCopy: { flex: 1, alignItems: 'center' }, monthText: { color: COLORS.ink, fontSize: 15, fontWeight: '900' }, monthSub: { color: COLORS.muted, fontSize: 8, marginTop: 3 }, weekRow: { flexDirection: 'row', marginTop: 15 }, weekday: { width: `${100 / 7}%`, textAlign: 'center', color: COLORS.muted, fontSize: 9, fontWeight: '800', paddingBottom: 6 }, sunday: { color: '#D16A58' }, saturday: { color: '#6A8FC0' }, calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' }, dayCell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, marginBottom: 2 }, dayCellActive: { backgroundColor: COLORS.greenDark }, dayNumber: { color: COLORS.ink, fontSize: 10, fontWeight: '700' }, dayNumberActive: { color: 'white', fontWeight: '900' }, todayNumber: { color: COLORS.green, fontWeight: '900' }, dayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent', marginTop: 3 }, dayDotOn: { backgroundColor: COLORS.coral }, calendarLegend: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'flex-end', marginTop: 5 }, legendDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.coral }, legendText: { color: COLORS.muted, fontSize: 8, marginRight: 7 }, todayRing: { borderRadius: 5, borderWidth: 1, borderColor: COLORS.green, paddingHorizontal: 5, paddingVertical: 2 }, todayRingText: { color: COLORS.green, fontSize: 7, fontWeight: '800' },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 }, selectedDate: { color: COLORS.ink, fontSize: 15, fontWeight: '900' }, selectedSub: { color: COLORS.muted, fontSize: 9, marginTop: 4 }, addButton: { minHeight: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 12, borderRadius: 11, backgroundColor: COLORS.green }, addText: { color: 'white', fontSize: 9, fontWeight: '900' }, entryCard: { backgroundColor: 'white', borderRadius: 17, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.line, marginBottom: 10 }, entryPhoto: { width: '100%', height: 196, backgroundColor: COLORS.mint }, entryDetails: { paddingHorizontal: 13, paddingVertical: 12 }, cropTag: { flexDirection: 'row', alignItems: 'center', gap: 4 }, cropTagText: { color: COLORS.green, fontSize: 9, fontWeight: '900' }, entryTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900', marginTop: 6 }, entryTime: { color: COLORS.muted, fontSize: 8, marginTop: 4 }, emptyDay: { alignItems: 'center', padding: 20, backgroundColor: 'white', borderRadius: 17, borderWidth: 1, borderColor: COLORS.line }, emptyIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: COLORS.lavender, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginTop: 9 }, emptyText: { color: COLORS.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 5 }, emptyButton: { minHeight: 37, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.green, marginTop: 11 }, emptyButtonText: { color: 'white', fontSize: 9, fontWeight: '900' },
  timelineHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }, timelineTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '900' }, timelineSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 }, timelineCount: { color: COLORS.violet, fontSize: 9, fontWeight: '900' }, timelineStrip: { gap: 9, paddingBottom: 6 }, timelineItem: { width: 104, padding: 6, borderRadius: 13, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, timelinePhoto: { width: 90, height: 72, borderRadius: 9, backgroundColor: COLORS.mint }, timelineCrop: { color: COLORS.ink, fontSize: 9, fontWeight: '800', marginTop: 6 }, timelineDate: { color: COLORS.muted, fontSize: 8, marginTop: 2 }, timelineEmpty: { padding: 13, borderRadius: 13, backgroundColor: COLORS.lavender }, timelineEmptyText: { color: '#5F4C8E', textAlign: 'center', fontSize: 9 },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#14261977' }, sheet: { maxHeight: '92%', backgroundColor: 'white', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingBottom: 25 }, sheetHandle: { width: 42, height: 5, borderRadius: 4, backgroundColor: '#CFD8CF', alignSelf: 'center', marginTop: 10, marginBottom: 13 }, sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, modalTitle: { color: COLORS.ink, fontSize: 18, fontWeight: '900' }, sheetBody: { paddingBottom: 15 }, photoPicker: { height: 150, borderRadius: 17, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginTop: 14 }, camera: { width: 48, height: 48, borderRadius: 17, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, pickText: { color: COLORS.greenDark, fontWeight: '900', fontSize: 10, marginTop: 8 }, selectedPhoto: { width: '100%', height: '100%' }, label: { color: COLORS.ink, fontSize: 10, fontWeight: '900', marginTop: 15, marginBottom: 7 }, cropChoices: { gap: 7 }, cropChip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.canvas }, cropChipOn: { backgroundColor: COLORS.green }, cropChipText: { color: COLORS.muted, fontSize: 9, fontWeight: '800' }, cropChipTextOn: { color: 'white' }, input: { minHeight: 45, borderRadius: 12, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.canvas, paddingHorizontal: 13, color: COLORS.ink, fontSize: 10 }, modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 14 }, cancel: { minHeight: 43, justifyContent: 'center', paddingHorizontal: 14 }, cancelText: { color: COLORS.muted, fontWeight: '800', fontSize: 10 }, save: { minHeight: 43, justifyContent: 'center', paddingHorizontal: 17, borderRadius: 11, backgroundColor: COLORS.violet }, saveText: { color: 'white', fontWeight: '900', fontSize: 10 },
});
