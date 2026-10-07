import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { SectionTitle } from '@/components/SectionTitle';
import { FarmScene } from '@/components/FarmScene';
import { COLORS } from '@/theme';
import { useGarden } from '@/context/GardenContext';
import { useWeather } from '@/hooks/useWeather';
import { cropIssues, recommendCropCare } from '@/lib/gardenAdvisor';
import type { Crop, CropStage } from '@/types';
import type { CropIssue } from '@/lib/gardenAdvisor';

const stages: CropStage[] = ['발아', '유묘', '생장', '개화', '수확'];
const cropEmoji: Record<string, string> = { 토마토: '🍅', 상추: '🥬', 고추: '🌶️', 딸기: '🍓', 감자: '🥔', 오이: '🥒', 당근: '🥕', 깻잎: '🌿', 배추: '🥬' };
const emojiFor = (name: string) => Object.entries(cropEmoji).find(([key]) => name.includes(key))?.[1] ?? '🌱';

function standardStage(cropName: string, plantedAt: string): CropStage {
  const days = Math.max(0, Math.floor((Date.now() - new Date(plantedAt).getTime()) / 86400000));
  const thresholds = cropName.includes('상추') || cropName.includes('깻잎') ? [5, 12, 30, 45] : [6, 16, 40, 60];
  return days < thresholds[0] ? '발아' : days < thresholds[1] ? '유묘' : days < thresholds[2] ? '생장' : days < thresholds[3] ? '개화' : '수확';
}

function daysSince(date: string) {
  return Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 86400000));
}

export default function FarmScreen() {
  const garden = useGarden();
  const weather = useWeather();
  const { cropId } = useLocalSearchParams<{ cropId?: string }>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addModal, setAddModal] = useState(false);
  const [issue, setIssue] = useState<CropIssue>('normal');
  const [name, setName] = useState('');
  const [variety, setVariety] = useState('');
  const selectedCrop = useMemo(() => garden.crops.find((crop) => crop.id === selectedId) ?? null, [garden.crops, selectedId]);
  const advice = selectedCrop ? recommendCropCare(selectedCrop.name, selectedCrop.stage, issue, weather.temperature, weather.humidity) : null;
  const totalHarvest = garden.crops.reduce((sum, crop) => sum + (crop.harvestKg ?? 0), 0);

  useEffect(() => {
    if (cropId) setSelectedId(cropId);
  }, [cropId]);

  const openCrop = (crop: Crop) => {
    setIssue('normal');
    setSelectedId(crop.id);
  };
  const closeCrop = () => setSelectedId(null);
  const saveCrop = () => {
    if (!name.trim()) { Alert.alert('작물 이름을 입력해 주세요.'); return; }
    garden.addCrop(name.trim(), variety.trim());
    setName('');
    setVariety('');
    setAddModal(false);
  };
  const removeCrop = (crop: Crop) => Alert.alert('작물 삭제', `${crop.name} 기록을 삭제할까요?`, [
    { text: '취소', style: 'cancel' },
    { text: '삭제', style: 'destructive', onPress: () => { garden.removeCrop(crop.id); closeCrop(); } },
  ]);
  const nextStage = (crop: Crop) => stages[Math.min(stages.indexOf(crop.stage) + 1, stages.length - 1)];
  const maturity = (crop: Crop) => {
    const difference = stages.indexOf(crop.stage) - stages.indexOf(standardStage(crop.name, crop.plantedAt));
    return difference < -1 ? '관찰 필요' : difference > 1 ? '단계 확인' : '잘 자라고 있어요';
  };

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.eyebrow}>MY FARM · 나의 작물 기록</Text>
      <Text style={styles.title}>디지털 팜</Text>
      <Text style={styles.sub}>밭의 작물을 눌러 오늘의 상태와 관리 추천을 확인해요.</Text>

      <View style={styles.summary}>
        <Text style={styles.summaryEmoji}>🌿</Text>
        <View style={styles.summaryCopy}><Text style={styles.summaryTitle}>나의 텃밭</Text><Text style={styles.summarySub}>작물 {garden.crops.length}종 · 누적 수확 {totalHarvest.toFixed(1)}kg</Text></View>
        <View style={styles.sunBadge}><Text style={{ fontSize: 17 }}>☀️</Text><Text style={styles.weatherTemp}>{weather.temperature === null ? '--°' : `${weather.temperature}°`}</Text></View>
      </View>

      <View style={styles.plotHeader}><View><Text style={styles.plotTitle}>오늘의 밭</Text><Text style={styles.plotSub}>작물 밭을 터치해 상태를 확인해요</Text></View><View style={styles.farmCount}><Ionicons name="leaf" size={13} color={COLORS.green} /><Text style={styles.farmCountText}>{garden.crops.length}칸</Text></View></View>
      <FarmScene crops={garden.crops} onCropPress={(cropId) => { const crop = garden.crops.find((item) => item.id === cropId); if (crop) openCrop(crop); }} onAddPress={() => setAddModal(true)} />

      <View style={styles.legend}><Ionicons name="hand-left-outline" size={16} color={COLORS.green} /><Text style={styles.legendText}>작물을 누르면 생육 상태, 표준 비교, 관리 기록과 AI 추천을 볼 수 있어요.</Text></View>
      <SectionTitle title="오늘 할 일" action={`${garden.tasks.filter((task) => task.done).length}/${garden.tasks.length} 완료`} />
      {garden.tasks.slice(0, 4).map((task) => <Pressable key={task.id} accessibilityRole="button" hitSlop={4} onPress={() => garden.toggleTask(task.id)} style={styles.taskRow}>
        <View style={[styles.check, task.done && styles.checked]}>{task.done ? <Ionicons name="checkmark" size={14} color="white" /> : null}</View>
        <View style={{ flex: 1 }}><Text style={[styles.taskTitle, task.done && styles.taskDone]}>{task.title}</Text><Text style={styles.taskCrop}>{task.cropName}</Text></View>
        <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
      </Pressable>)}
    </ScrollView>

    <Modal transparent visible={Boolean(selectedCrop)} animationType="slide" onRequestClose={closeCrop}>
      <View style={styles.shade}><KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {selectedCrop ? <View style={styles.detailSheet}>
          <View style={styles.sheetHandle} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
            <View style={styles.detailHeader}>
              <View style={styles.detailPlant}><Text style={{ fontSize: 31 }}>{emojiFor(selectedCrop.name)}</Text></View>
              <View style={{ flex: 1 }}><Text style={styles.detailName}>{selectedCrop.name}</Text><Text style={styles.detailVariety}>{selectedCrop.variety}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="상세 닫기" hitSlop={12} onPress={closeCrop} style={styles.closeButton}><Ionicons name="close" size={20} color={COLORS.ink} /></Pressable>
            </View>

            <View style={styles.statusCard}>
              <View style={styles.statusTop}><View><Text style={styles.statusLabel}>현재 생육 상태</Text><Text style={styles.statusStage}>{selectedCrop.stage} · {daysSince(selectedCrop.plantedAt)}일차</Text></View><View style={styles.statusBadge}><Text style={styles.statusBadgeText}>{maturity(selectedCrop)}</Text></View></View>
              <View style={styles.progressMeta}><Text style={styles.progressLabel}>수동 기록 생육률</Text><Text style={styles.progressValue}>{selectedCrop.progress}%</Text></View>
              <View style={styles.track}><View style={[styles.fill, { width: `${selectedCrop.progress}%` }]} /></View>
              <View style={styles.comparison}><Ionicons name="git-compare-outline" size={16} color={COLORS.violet} /><Text style={styles.compareText}>표준 생육 단계</Text><Text style={styles.compareValue}>{standardStage(selectedCrop.name, selectedCrop.plantedAt)}</Text></View>
            </View>

            <Text style={styles.sectionHeading}>생육 기록 보정</Text>
            <View style={styles.actionRow}>
              <Pressable accessibilityRole="button" hitSlop={6} onPress={() => garden.adjustCrop(selectedCrop.id, -5)} style={styles.adjustButton}><Text style={styles.adjustText}>−5%</Text></Pressable>
              <Pressable accessibilityRole="button" hitSlop={6} onPress={() => garden.adjustCrop(selectedCrop.id, 5)} style={styles.adjustButton}><Text style={styles.adjustText}>＋5%</Text></Pressable>
              {selectedCrop.stage === '수확'
                ? <Pressable accessibilityRole="button" onPress={() => garden.recordHarvest(selectedCrop.id, 0.5)} style={styles.harvestButton}><Ionicons name="basket-outline" size={15} color="white" /><Text style={styles.actionWhite}>+0.5kg 수확</Text></Pressable>
                : <Pressable accessibilityRole="button" onPress={() => garden.setStage(selectedCrop.id, nextStage(selectedCrop))} style={styles.nextButton}><Text style={styles.actionWhite}>다음 단계 →</Text></Pressable>}
            </View>
            {selectedCrop.stage === '수확' ? <Text style={styles.harvestRecord}>누적 수확량 {((selectedCrop.harvestKg ?? 0)).toFixed(1)}kg</Text> : null}

            <View style={styles.advisorHeader}><View style={styles.aiSpark}><Ionicons name="sparkles" size={17} color={COLORS.violet} /></View><View style={{ flex: 1 }}><Text style={styles.aiTitle}>GardenBuddy AI 재배 코치</Text><Text style={styles.aiSub}>관찰한 증상과 현재 날씨를 바탕으로 추천해요</Text></View></View>
            <Text style={styles.symptomPrompt}>작물에서 어떤 점이 보이나요?</Text>
            <View style={styles.issueGrid}>{cropIssues.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => setIssue(item.id)} style={[styles.issueChip, issue === item.id && styles.issueChipOn]}><Text style={{ fontSize: 14 }}>{item.icon}</Text><Text style={[styles.issueText, issue === item.id && styles.issueTextOn]}>{item.label}</Text></Pressable>)}</View>
            {advice ? <View style={styles.adviceCard}>
              <View style={styles.adviceHeadline}><Ionicons name="bulb-outline" size={18} color="#9A6D0B" /><Text style={styles.adviceTitle}>{advice.headline}</Text></View>
              <Text style={styles.possibleCause}>가능 원인 · {advice.possibleCause}</Text>
              {advice.actions.map((action, index) => <View key={`${index}-${action}`} style={styles.adviceAction}><Text style={styles.actionNumber}>{index + 1}</Text><Text style={styles.adviceText}>{action}</Text></View>)}
              {advice.weatherNote ? <View style={styles.weatherNote}><Ionicons name="sunny-outline" size={15} color="#99651A" /><Text style={styles.weatherNoteText}>{advice.weatherNote}</Text></View> : null}
              <Text style={styles.aiDisclaimer}>증상만으로 병해를 확정하지 않아요. 이상 상태가 계속되면 농업기술센터에 문의해 주세요.</Text>
            </View> : null}
            <View style={styles.bottomActions}><Pressable accessibilityRole="button" onPress={() => removeCrop(selectedCrop)} style={styles.deleteButton}><Ionicons name="trash-outline" size={16} color={COLORS.coral} /><Text style={styles.deleteText}>작물 삭제</Text></Pressable><Pressable accessibilityRole="button" onPress={closeCrop} style={styles.doneButton}><Text style={styles.doneButtonText}>확인</Text></Pressable></View>
          </ScrollView>
        </View> : null}
      </KeyboardAvoidingView></View>
    </Modal>

    <Modal transparent visible={addModal} animationType="slide" onRequestClose={() => setAddModal(false)}>
      <View style={styles.shade}><KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.addSheet}><View style={styles.sheetHandle} /><Text style={styles.addTitle}>새 작물 등록 🌱</Text><Text style={styles.label}>작물 이름</Text><TextInput value={name} onChangeText={setName} placeholder="예: 방울토마토" style={styles.input} returnKeyType="next" /><Text style={styles.label}>품종 또는 밭 위치</Text><TextInput value={variety} onChangeText={setVariety} placeholder="예: 대추방울 · 1번 두둑" style={styles.input} returnKeyType="done" /><View style={styles.addActions}><Pressable accessibilityRole="button" onPress={() => setAddModal(false)} style={styles.cancelButton}><Text style={styles.cancelText}>취소</Text></Pressable><Pressable accessibilityRole="button" onPress={saveCrop} style={styles.saveButton}><Text style={styles.saveText}>텃밭에 심기</Text></Pressable></View></View>
      </KeyboardAvoidingView></View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { padding: 20, paddingBottom: 35 }, eyebrow: { color: COLORS.green, fontWeight: '800', fontSize: 10, letterSpacing: 1.2, marginTop: 9 }, title: { color: COLORS.ink, fontSize: 28, fontWeight: '900', marginTop: 5 }, sub: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 6, marginBottom: 18 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.lime, padding: 15, borderRadius: 18, marginBottom: 24 }, summaryEmoji: { fontSize: 26 }, summaryCopy: { flex: 1 }, summaryTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '800' }, summarySub: { color: COLORS.greenDark, fontSize: 10, marginTop: 4 }, sunBadge: { minWidth: 43, minHeight: 42, borderRadius: 14, backgroundColor: '#FFFFFFAA', alignItems: 'center', justifyContent: 'center', padding: 4 }, weatherTemp: { color: COLORS.greenDark, fontSize: 9, fontWeight: '800', marginTop: 1 },
  plotHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, plotTitle: { color: COLORS.ink, fontSize: 18, fontWeight: '900' }, plotSub: { color: COLORS.muted, fontSize: 10, marginTop: 3 }, farmCount: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 10, backgroundColor: COLORS.greenLight }, farmCountText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '900' }, addButton: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 40, backgroundColor: COLORS.green, borderRadius: 13, paddingHorizontal: 13 }, addButtonText: { color: 'white', fontSize: 11, fontWeight: '800' },
  plot: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: '#D4E5D0', backgroundColor: '#EAF4E5' }, plotCell: { width: '47%', minHeight: 164, alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 17, borderWidth: 1, borderColor: '#E2EADF', backgroundColor: '#FFFFFF', elevation: 1 }, pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] }, plantBubble: { width: 58, height: 58, borderRadius: 21, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }, plantEmoji: { fontSize: 32 }, plotCropName: { color: COLORS.ink, fontSize: 13, fontWeight: '900', maxWidth: '100%' }, plotStage: { color: COLORS.muted, fontSize: 10, marginTop: 4 }, miniTrack: { width: '92%', height: 5, borderRadius: 4, backgroundColor: '#EEF1EC', overflow: 'hidden', marginTop: 9 }, miniFill: { height: '100%', borderRadius: 4, backgroundColor: COLORS.green }, healthLabel: { color: COLORS.greenDark, fontSize: 9, fontWeight: '700', marginTop: 6 }, emptyCell: { width: '47%', minHeight: 164, alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 17, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#B8D0B2', backgroundColor: '#F8FCF6' }, emptyCircle: { width: 48, height: 48, borderRadius: 17, backgroundColor: '#E4F2DF', alignItems: 'center', justifyContent: 'center', marginBottom: 7 }, emptyCellTitle: { color: COLORS.greenDark, fontSize: 11, fontWeight: '800' }, emptyCellSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 },
  legend: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: 13, backgroundColor: COLORS.lavender, marginTop: 13, marginBottom: 22 }, legendText: { flex: 1, color: '#5D5378', fontSize: 10, lineHeight: 15 }, taskRow: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 60, padding: 12, marginBottom: 8, borderRadius: 15, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: '#C8D5C8', alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: COLORS.green, borderColor: COLORS.green }, taskTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '800' }, taskDone: { color: COLORS.muted, textDecorationLine: 'line-through' }, taskCrop: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  shade: { flex: 1, backgroundColor: '#14261977', justifyContent: 'flex-end' }, keyboard: { flex: 1, width: '100%', justifyContent: 'flex-end' }, detailSheet: { maxHeight: '94%', backgroundColor: COLORS.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' }, sheetContent: { paddingHorizontal: 20, paddingBottom: 32 }, sheetHandle: { width: 42, height: 5, borderRadius: 4, backgroundColor: '#CFD8CF', alignSelf: 'center', marginTop: 10, marginBottom: 13 }, detailHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 15 }, detailPlant: { width: 58, height: 58, borderRadius: 20, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, detailName: { color: COLORS.ink, fontSize: 20, fontWeight: '900' }, detailVariety: { color: COLORS.muted, fontSize: 11, marginTop: 4 }, closeButton: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  statusCard: { backgroundColor: 'white', borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, padding: 15 }, statusTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, statusLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '700' }, statusStage: { color: COLORS.ink, fontSize: 16, fontWeight: '900', marginTop: 4 }, statusBadge: { backgroundColor: COLORS.greenLight, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 }, statusBadgeText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '800' }, progressMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }, progressLabel: { color: COLORS.muted, fontSize: 10 }, progressValue: { color: COLORS.green, fontSize: 11, fontWeight: '900' }, track: { height: 8, backgroundColor: '#EEF1EC', borderRadius: 5, marginTop: 7, overflow: 'hidden' }, fill: { height: 8, borderRadius: 5, backgroundColor: COLORS.green }, comparison: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 13, padding: 10, borderRadius: 11, backgroundColor: COLORS.lavender }, compareText: { color: '#756A86', fontSize: 10, flex: 1 }, compareValue: { color: COLORS.violet, fontSize: 11, fontWeight: '900' },
  sectionHeading: { color: COLORS.ink, fontSize: 13, fontWeight: '900', marginTop: 18, marginBottom: 8 }, actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, adjustButton: { minWidth: 53, minHeight: 43, borderWidth: 1, borderColor: COLORS.line, backgroundColor: 'white', borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, adjustText: { color: COLORS.greenDark, fontSize: 12, fontWeight: '900' }, nextButton: { flex: 1, minHeight: 43, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.green, borderRadius: 12 }, harvestButton: { flex: 1, minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.coral, borderRadius: 12 }, actionWhite: { color: 'white', fontSize: 10, fontWeight: '800' }, harvestRecord: { color: COLORS.muted, fontSize: 10, marginTop: 7 },
  advisorHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 22, marginBottom: 11 }, aiSpark: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.lavender, alignItems: 'center', justifyContent: 'center' }, aiTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900' }, aiSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 }, symptomPrompt: { color: COLORS.ink, fontSize: 11, fontWeight: '800', marginBottom: 8 }, issueGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, issueChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 9, minHeight: 38, borderRadius: 11, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, issueChipOn: { backgroundColor: COLORS.greenDark, borderColor: COLORS.greenDark }, issueText: { color: COLORS.muted, fontSize: 9, fontWeight: '700' }, issueTextOn: { color: 'white' }, adviceCard: { backgroundColor: '#FFF9EA', borderWidth: 1, borderColor: '#F1E2B8', borderRadius: 17, padding: 14, marginTop: 11 }, adviceHeadline: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 }, adviceTitle: { flex: 1, color: '#59471D', fontSize: 12, lineHeight: 18, fontWeight: '900' }, possibleCause: { color: '#796938', fontSize: 10, lineHeight: 16, marginTop: 7 }, adviceAction: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 10 }, actionNumber: { width: 19, height: 19, borderRadius: 7, backgroundColor: '#F6E8BC', color: '#795F20', textAlign: 'center', textAlignVertical: 'center', fontSize: 9, fontWeight: '900', overflow: 'hidden' }, adviceText: { flex: 1, color: '#544D3B', fontSize: 10, lineHeight: 16 }, weatherNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 11, padding: 9, borderRadius: 10, backgroundColor: '#F7ECCD' }, weatherNoteText: { flex: 1, color: '#6F551D', fontSize: 9, lineHeight: 14 }, aiDisclaimer: { color: '#8D8060', fontSize: 9, lineHeight: 14, marginTop: 10 },
  bottomActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17 }, deleteButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, paddingHorizontal: 8 }, deleteText: { color: COLORS.coral, fontSize: 10, fontWeight: '800' }, doneButton: { minWidth: 100, minHeight: 43, borderRadius: 12, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }, doneButtonText: { color: 'white', fontSize: 11, fontWeight: '900' },
  addSheet: { backgroundColor: 'white', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingBottom: 30 }, addTitle: { color: COLORS.ink, fontSize: 19, fontWeight: '900', marginBottom: 17 }, label: { color: COLORS.ink, fontSize: 11, fontWeight: '800', marginBottom: 7, marginTop: 9 }, input: { height: 48, borderRadius: 13, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.canvas, paddingHorizontal: 13, marginBottom: 5, color: COLORS.ink }, addActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 15 }, cancelButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 15 }, cancelText: { color: COLORS.muted, fontWeight: '700' }, saveButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 17, borderRadius: 12, backgroundColor: COLORS.green }, saveText: { color: 'white', fontWeight: '900' },
});
