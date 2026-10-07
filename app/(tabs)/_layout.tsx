import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/theme';
import type { IoniconName } from '@/types';

const tabIcons: Record<string, IoniconName> = { index: 'home-outline', farm: 'leaf-outline', diary: 'calendar-outline', community: 'people-outline', ranking: 'trophy-outline' };
export default function TabLayout() {
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false, tabBarActiveTintColor: COLORS.green, tabBarInactiveTintColor: '#98A19A',
    tabBarLabelStyle: { fontSize: 9, fontWeight: '700', marginBottom: 3 }, tabBarStyle: { height: 64, paddingTop: 7, borderTopColor: COLORS.line, backgroundColor: 'white' },
    tabBarIcon: ({ color, size }) => <Ionicons name={tabIcons[route.name] ?? 'ellipse-outline'} color={color} size={size} />,
  })}>
    <Tabs.Screen name="index" options={{ title: '홈' }} />
    <Tabs.Screen name="farm" options={{ title: '디지털 팜' }} />
    <Tabs.Screen name="diary" options={{ title: '성장 일기' }} />
    <Tabs.Screen name="community" options={{ title: '커뮤니티' }} />
    <Tabs.Screen name="ranking" options={{ title: '랭킹' }} />
  </Tabs>;
}
