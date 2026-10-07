import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/theme';
import { useGarden } from '@/context/GardenContext';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type RankRow = { id: string; name: string; region: string; points: number; harvestKg: number; emoji: string };
const demoRows: RankRow[] = [
  { id: 'demo-green', name: '초록손가락', region: '양평군', points: 980, harvestKg: 8.4, emoji: '👩🏻‍🌾' },
  { id: 'demo-seed', name: '씨앗친구', region: '양평군', points: 925, harvestKg: 7.1, emoji: '👨🏽‍🌾' },
  { id: 'demo-sun', name: '햇살텃밭', region: '양평군', points: 890, harvestKg: 6.8, emoji: '👩🏾‍🌾' },
];
const medals = ['🥇', '🥈', '🥉'];

export default function RankingScreen() {
  const garden = useGarden();
  const { user } = useAuth();
  const [rows, setRows] = useState<RankRow[]>([]);
  const [loading, setLoading] = useState(false);
  const harvestKg = garden.crops.reduce((sum, crop) => sum + (crop.harvestKg ?? 0), 0);
  const tasksDone = garden.tasks.filter((task) => task.done).length;
  const points = Math.round(harvestKg * 120 + tasksDone * 35 + garden.entries.length * 25 + garden.crops.length * 15);
  const myId = user?.id ?? 'guest';
  const isDemo = !isSupabaseConfigured || !supabase || myId.startsWith('demo:');
  const myRank = rows.findIndex((row) => row.id === myId) + 1;
  const topThree = rows.slice(0, 3);
  const remaining = rows.slice(3);
  const rankLabel = useMemo(() => myRank ? `${myRank}위` : '집계 중', [myRank]);

  useEffect(() => {
    let alive = true;
    const myName = user?.email?.split('@')[0] || '나의 텃밭';
    if (isDemo) {
      const me: RankRow = { id: myId, name: myName, region: '양평군', points, harvestKg, emoji: '🌱' };
      const merged = [...demoRows.filter((row) => row.id !== myId), me].sort((a, b) => b.points - a.points);
      setRows(merged);
      setLoading(false);
      return () => { alive = false; };
    }

    setLoading(true);
    void (async () => {
      const { error: writeError } = await supabase!.from('garden_leaderboard').upsert({
        user_id: myId,
        display_name: myName,
        region: '양평군',
        harvest_kg: Number(harvestKg.toFixed(1)),
        tasks_completed: tasksDone,
        growth_photos: garden.entries.length,
        crops_registered: garden.crops.length,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
      const { data, error } = await supabase!.from('garden_leaderboard_scores').select('user_id, display_name, region, points, harvest_kg').eq('region', '양평군').order('points', { ascending: false }).limit(50);
      if (!alive) return;
      if (!error && data) {
        setRows(data.map((row: any) => ({ id: row.user_id, name: row.display_name, region: row.region, points: row.points ?? 0, harvestKg: Number(row.harvest_kg ?? 0), emoji: row.user_id === myId ? '🌱' : '👩🏻‍🌾' })));
      } else if (writeError) {
        setRows([{ id: myId, name: myName, region: '양평군', points, harvestKg, emoji: '🌱' }]);
      }
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [garden.crops.length, garden.entries.length, harvestKg, isDemo, myId, points, tasksDone, user?.email]);

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.brandRow}><View style={styles.brandIcon}><Ionicons name="leaf" size={16} color="white" /></View><Text style={styles.brand}>GardenBuddy</Text><View style={{ flex: 1 }} /><View style={styles.season}><Text style={styles.seasonText}>2026 시즌</Text></View></View>
      <Text style={styles.eyebrow}>GARDENER LEADERBOARD</Text><Text style={styles.title}>이번 달 가드너 랭킹</Text><Text style={styles.subtitle}>함께 키운 기록을 나누고 서로 응원해요.</Text>
      <View style={styles.region}><Ionicons name="location" size={14} color={COLORS.green} /><Text style={styles.regionText}>양평군 텃밭</Text><View style={{ flex: 1 }} /><Text style={styles.regionHint}>{isDemo ? '체험 순위 예시' : '주간 업데이트'}</Text></View>

      {loading ? <View style={styles.loading}><ActivityIndicator color={COLORS.green} /><Text style={styles.loadingText}>랭킹을 불러오고 있어요</Text></View> : <>
        <View style={styles.podium}>
          {topThree.map((row, index) => <View key={row.id} style={[styles.podiumItem, index === 0 && styles.podiumWinner]}>
            <Text style={styles.medal}>{medals[index]}</Text><View style={[styles.avatar, index === 0 && styles.avatarWinner]}><Text style={styles.avatarEmoji}>{row.emoji}</Text></View><Text numberOfLines={1} style={[styles.podiumName, index === 0 && styles.winnerName]}>{row.name}</Text><Text style={styles.podiumRegion}>{row.region}</Text><Text style={[styles.podiumPoints, index === 0 && styles.winnerPoints]}>{row.points}<Text style={styles.podiumUnit}>점</Text></Text>
          </View>)}
        </View>

        <View style={styles.listCard}>
          <View style={styles.listTitleRow}><Text style={styles.listTitle}>이웃 가드너</Text><Text style={styles.listSubtitle}>수확과 돌봄 기록으로 쌓은 점수</Text></View>
          {remaining.map((row, index) => <View key={row.id} style={[styles.rankRow, row.id === myId && styles.myRankRow]}>
            <Text style={styles.rankNumber}>{index + 4}</Text><View style={[styles.rankAvatar, row.id === myId && styles.myAvatar]}><Text style={styles.rankEmoji}>{row.emoji}</Text></View><View style={{ flex: 1 }}><Text style={styles.rankName}>{row.name}{row.id === myId ? ' · 나' : ''}</Text><Text style={styles.rankRegion}>{row.region} · 수확 {row.harvestKg.toFixed(1)}kg</Text></View><Text style={styles.rankPoints}>{row.points}<Text style={styles.pointsUnit}>점</Text></Text>
          </View>)}
          {remaining.length === 0 ? <View style={styles.singleRank}><Text style={styles.singleRankText}>이웃이 더 많이 참여하면 순위가 여기에 표시돼요.</Text></View> : null}
        </View>

        <View style={styles.myStats}>
          <View style={styles.myStatsHead}><View><Text style={styles.myStatsKicker}>MY GARDEN STATS</Text><Text style={styles.myStatsTitle}>나의 이번 시즌 기록</Text></View><View style={styles.rankBadge}><Text style={styles.rankBadgeText}>{rankLabel}</Text></View></View>
          <View style={styles.statGrid}><View style={styles.stat}><Text style={styles.statNumber}>{points}</Text><Text style={styles.statLabel}>가드너 점수</Text></View><View style={styles.statDivider} /><View style={styles.stat}><Text style={styles.statNumber}>{harvestKg.toFixed(1)}kg</Text><Text style={styles.statLabel}>누적 수확</Text></View><View style={styles.statDivider} /><View style={styles.stat}><Text style={styles.statNumber}>{tasksDone}</Text><Text style={styles.statLabel}>완료한 돌봄</Text></View></View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(100, (points % 1000) / 10)}%` }]} /><View style={styles.progressMarker}><Text style={styles.progressMarkerText}>{points % 1000}/1000</Text></View></View>
          <Text style={styles.pointsNote}>수확 1kg +120점 · 돌봄 완료 +35점 · 성장 사진 +25점 · 작물 등록 +15점</Text>
        </View>
      </>}
      {isDemo ? <View style={styles.demoNote}><Ionicons name="information-circle-outline" size={15} color={COLORS.violet} /><Text style={styles.demoNoteText}>체험 모드에서는 이웃 순위가 예시로 보여요. Supabase를 연결하면 실제 지역 가드너 기록으로 바뀝니다.</Text></View> : null}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { padding: 18, paddingBottom: 32 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 7, paddingBottom: 15 }, brandIcon: { width: 27, height: 27, borderRadius: 10, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }, brand: { color: COLORS.greenDark, fontSize: 14, fontWeight: '900' }, season: { backgroundColor: COLORS.greenLight, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 }, seasonText: { color: COLORS.greenDark, fontSize: 8, fontWeight: '900' }, eyebrow: { color: COLORS.violet, fontSize: 8, fontWeight: '900', letterSpacing: 1 }, title: { color: COLORS.ink, fontSize: 23, fontWeight: '900', marginTop: 4 }, subtitle: { color: COLORS.muted, fontSize: 10, marginTop: 5 }, region: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, alignSelf: 'flex-start', paddingHorizontal: 10, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, borderRadius: 11, marginTop: 16 }, regionText: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, regionHint: { color: COLORS.violet, fontSize: 8, fontWeight: '900' },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 7, minHeight: 196, paddingTop: 17, paddingBottom: 14, paddingHorizontal: 8, borderRadius: 21, backgroundColor: '#E8F4E1', marginTop: 14 }, podiumItem: { flex: 1, minHeight: 142, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 5, paddingBottom: 12, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: '#D4E4CD' }, podiumWinner: { minHeight: 172, backgroundColor: '#FFE79A', borderWidth: 1, borderColor: '#F2CF61' }, medal: { fontSize: 21, marginBottom: 2 }, avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, avatarWinner: { width: 50, height: 50, borderRadius: 18, borderWidth: 2, borderColor: '#E9C153' }, avatarEmoji: { fontSize: 25 }, podiumName: { color: COLORS.ink, fontSize: 9, fontWeight: '900', maxWidth: '100%', marginTop: 5 }, winnerName: { color: '#775A10', fontSize: 10 }, podiumRegion: { color: COLORS.muted, fontSize: 7, marginTop: 2 }, podiumPoints: { color: COLORS.greenDark, fontSize: 12, fontWeight: '900', marginTop: 5 }, winnerPoints: { color: '#8A6408', fontSize: 14 }, podiumUnit: { fontSize: 8, fontWeight: '700' },
  listCard: { backgroundColor: 'white', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.line, marginTop: 13 }, listTitleRow: { marginBottom: 6 }, listTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900' }, listSubtitle: { color: COLORS.muted, fontSize: 8, marginTop: 3 }, rankRow: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 54, borderTopWidth: 1, borderTopColor: COLORS.line, paddingVertical: 6 }, myRankRow: { backgroundColor: '#F0F9EA', marginHorizontal: -6, paddingHorizontal: 6, borderRadius: 10 }, rankNumber: { width: 19, color: COLORS.muted, fontSize: 11, fontWeight: '900', textAlign: 'center' }, rankAvatar: { width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.peach, alignItems: 'center', justifyContent: 'center' }, myAvatar: { backgroundColor: COLORS.greenLight }, rankEmoji: { fontSize: 19 }, rankName: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, rankRegion: { color: COLORS.muted, fontSize: 8, marginTop: 3 }, rankPoints: { color: COLORS.greenDark, fontSize: 11, fontWeight: '900' }, pointsUnit: { color: COLORS.muted, fontSize: 7 }, singleRank: { padding: 13, backgroundColor: COLORS.canvas, borderRadius: 11, marginTop: 6 }, singleRankText: { color: COLORS.muted, fontSize: 8, textAlign: 'center' },
  myStats: { padding: 15, borderRadius: 19, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line, marginTop: 13 }, myStatsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, myStatsKicker: { color: COLORS.green, fontSize: 7, letterSpacing: 1, fontWeight: '900' }, myStatsTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900', marginTop: 4 }, rankBadge: { borderRadius: 9, backgroundColor: COLORS.lime, paddingHorizontal: 10, paddingVertical: 7 }, rankBadgeText: { color: COLORS.greenDark, fontSize: 9, fontWeight: '900' }, statGrid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 15 }, stat: { alignItems: 'center', flex: 1 }, statNumber: { color: COLORS.greenDark, fontSize: 14, fontWeight: '900' }, statLabel: { color: COLORS.muted, fontSize: 8, marginTop: 4 }, statDivider: { width: 1, height: 27, backgroundColor: COLORS.line }, progressTrack: { height: 7, borderRadius: 4, backgroundColor: '#EDF1E9', marginTop: 15, position: 'relative' }, progressFill: { height: 7, borderRadius: 4, backgroundColor: COLORS.green }, progressMarker: { position: 'absolute', right: 0, top: -19, borderRadius: 6, backgroundColor: COLORS.lime, paddingHorizontal: 5, paddingVertical: 3 }, progressMarkerText: { color: COLORS.greenDark, fontSize: 7, fontWeight: '900' }, pointsNote: { color: COLORS.muted, fontSize: 7, lineHeight: 12, marginTop: 11 }, demoNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, padding: 11, borderRadius: 12, backgroundColor: COLORS.lavender, marginTop: 12 }, demoNoteText: { flex: 1, color: '#5C4A8A', fontSize: 8, lineHeight: 13 }, loading: { height: 190, alignItems: 'center', justifyContent: 'center', gap: 9 }, loadingText: { color: COLORS.muted, fontSize: 9 },
});
