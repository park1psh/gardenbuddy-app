import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import type { Crop } from '@/types';

const cropEmoji: Record<string, string> = { 토마토: '🍅', 상추: '🥬', 고추: '🌶️', 딸기: '🍓', 감자: '🥔', 오이: '🥒', 당근: '🥕', 깻잎: '🌿', 배추: '🥬' };
const emojiFor = (name: string) => Object.entries(cropEmoji).find(([key]) => name.includes(key))?.[1] ?? '🌱';

export function FarmScene({ crops, maxCrops, onCropPress, onAddPress }: { crops: Crop[]; maxCrops?: number; onCropPress: (cropId: string) => void; onAddPress?: () => void }) {
  const visibleCrops = maxCrops ? crops.slice(0, maxCrops) : crops;

  return <View style={styles.scene}>
    <View style={styles.sky}>
      <Svg width="100%" height="100%" viewBox="0 0 360 132" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect width="360" height="132" fill="#AEE3F3" />
        <Circle cx="315" cy="27" r="17" fill="#FFD878" />
        <Ellipse cx="73" cy="34" rx="26" ry="9" fill="#F9FFF7" /><Circle cx="62" cy="30" r="10" fill="#F9FFF7" /><Circle cx="79" cy="26" r="13" fill="#F9FFF7" /><Circle cx="92" cy="32" r="9" fill="#F9FFF7" />
        <Ellipse cx="204" cy="50" rx="19" ry="7" fill="#F9FFF7" /><Circle cx="195" cy="47" r="8" fill="#F9FFF7" /><Circle cx="208" cy="44" r="10" fill="#F9FFF7" />
        <Path d="M0 91 Q48 40 112 80 Q163 29 222 78 Q282 30 360 77 L360 132 L0 132Z" fill="#91CF85" />
        <Path d="M0 101 Q68 61 131 94 Q208 50 266 92 Q316 64 360 88 L360 132 L0 132Z" fill="#76BF78" />
        <Path d="M0 112 Q79 83 148 106 Q224 77 288 103 Q327 88 360 98 L360 132 L0 132Z" fill="#64AE69" />
        <Path d="M0 119 Q78 98 151 117 Q230 92 360 113" fill="none" stroke="#D6E99B" strokeWidth="4" opacity="0.8" />
        <Path d="M8 118 L8 99 M30 113 L30 96 M52 108 L52 93 M74 104 L74 91 M96 102 L96 91 M8 103 L30 105 L52 101 L74 102 L96 101" fill="none" stroke="#A9774A" strokeWidth="2.5" />
        <Path d="M262 82 L299 57 L339 79 L339 111 L262 111Z" fill="#D4F0E2" stroke="#438C69" strokeWidth="3" />
        <Path d="M262 82 L299 57 L339 79 M299 57 L299 111 M320 68 L320 111 M262 95 L339 95" fill="none" stroke="#69A783" strokeWidth="2" />
        <Rect x="279" y="87" width="14" height="24" rx="2" fill="#A5DDB2" />
        <Path d="M281 102 Q285 89 289 102 M303 104 Q308 86 314 104 M324 104 Q329 89 334 104" fill="none" stroke="#378B51" strokeWidth="3" strokeLinecap="round" />
        <Circle cx="287" cy="96" r="3" fill="#F2A94C" /><Circle cx="310" cy="94" r="3" fill="#F2A94C" />
        <Line x1="111" y1="113" x2="248" y2="96" stroke="#A9774A" strokeWidth="3" />
        <Path d="M118 112 L122 101 M145 109 L149 98 M172 106 L176 95 M199 103 L203 92 M226 100 L230 89" stroke="#F0D8A7" strokeWidth="2" />
      </Svg>
      <View pointerEvents="none" style={styles.sceneHeading}><Text style={styles.sceneKicker}>VIRTUAL FARM</Text><Text style={styles.sceneTitle}>나의 작은 텃밭</Text></View>
    </View>
    <View style={styles.field}>
      <View style={styles.fieldTop}><Text style={styles.fieldLabel}>오늘도 쑥쑥 자라는 중</Text><Text style={styles.fieldHint}>작물을 눌러 상태 보기</Text></View>
      <View style={styles.beds}>
        {visibleCrops.map((crop) => <Pressable key={crop.id} accessibilityRole="button" accessibilityLabel={`${crop.name} 작물 상태 보기`} hitSlop={4} onPress={() => onCropPress(crop.id)} style={({ pressed }) => [styles.bed, pressed && styles.bedPressed]}>
          <View style={styles.plants}><Text style={styles.plant}>{emojiFor(crop.name)}</Text><Text style={[styles.plant, styles.plantSmall]}>{emojiFor(crop.name)}</Text><Text style={styles.plant}>{emojiFor(crop.name)}</Text></View>
          <View style={styles.bedFooter}><Text numberOfLines={1} style={styles.cropName}>{crop.name}</Text><View style={styles.stagePill}><Text style={styles.stageText}>{crop.stage}</Text></View></View>
          <View style={styles.growthTrack}><View style={[styles.growthFill, { width: `${Math.max(0, Math.min(100, crop.progress))}%` }]} /></View>
        </Pressable>)}
        {onAddPress ? <Pressable accessibilityRole="button" accessibilityLabel="작물 추가하기" onPress={onAddPress} style={({ pressed }) => [styles.addBed, pressed && styles.bedPressed]}><Ionicons name="add-circle" size={27} color="#F6FFE7" /><Text style={styles.addBedText}>새 작물</Text></Pressable> : null}
        {!visibleCrops.length && !onAddPress ? <View style={styles.emptyBed}><Text style={{ fontSize: 23 }}>🌱</Text><Text style={styles.emptyText}>텃밭을 채워보세요</Text></View> : null}
      </View>
      {maxCrops && crops.length > maxCrops ? <Text style={styles.moreText}>+ 작물 {crops.length - maxCrops}종 더 보기</Text> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  scene: { borderRadius: 23, overflow: 'hidden', borderWidth: 1, borderColor: '#C9DDBE', backgroundColor: '#9BD079' },
  sky: { height: 132, overflow: 'hidden', backgroundColor: '#AFE1F0' },
  sceneHeading: { position: 'absolute', left: 16, top: 14 }, sceneKicker: { color: '#397A59', fontSize: 8, fontWeight: '900', letterSpacing: 1.1 }, sceneTitle: { color: '#214D36', fontSize: 18, fontWeight: '900', marginTop: 3, textShadowColor: '#E8F8DB', textShadowRadius: 6 },
  field: { paddingHorizontal: 12, paddingTop: 9, paddingBottom: 10, backgroundColor: '#84C975' }, fieldTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }, fieldLabel: { color: '#F8FFF0', fontSize: 10, fontWeight: '900' }, fieldHint: { color: '#E6F7DE', fontSize: 8, fontWeight: '700' }, beds: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  bed: { width: '31.5%', minHeight: 74, justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 5, backgroundColor: '#8E603A', borderColor: '#A97B51', borderWidth: 2, borderRadius: 12, borderBottomWidth: 4, borderBottomColor: '#704729' }, bedPressed: { opacity: 0.78, transform: [{ scale: 0.96 }] }, plants: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', minHeight: 35 }, plant: { fontSize: 21 }, plantSmall: { fontSize: 16, marginTop: 7 }, bedFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3, marginTop: 1 }, cropName: { flex: 1, color: '#FFF9E9', fontSize: 8, fontWeight: '900' }, stagePill: { backgroundColor: '#F4F9D8', borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2 }, stageText: { color: '#527148', fontSize: 7, fontWeight: '900' }, growthTrack: { height: 3, borderRadius: 2, backgroundColor: '#6E492D', overflow: 'hidden', marginTop: 4 }, growthFill: { height: '100%', backgroundColor: '#D7F284', borderRadius: 2 },
  addBed: { width: '31.5%', minHeight: 68, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#F1FFE3', backgroundColor: '#65AD68', alignItems: 'center', justifyContent: 'center', gap: 2 }, addBedText: { color: 'white', fontSize: 8, fontWeight: '900' }, emptyBed: { minHeight: 62, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#8E603A', borderRadius: 12 }, emptyText: { color: 'white', fontSize: 10, fontWeight: '800' }, moreText: { color: 'white', fontSize: 8, textAlign: 'right', marginTop: 5, fontWeight: '800' },
});
