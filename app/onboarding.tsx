import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/theme';
import type { IoniconName } from '@/types';

const environments: { id: string; title: string; description: string; icon: IoniconName }[] = [
  { id: 'hobby', title: '취미 가드너', description: '베란다와 작은 텃밭에서 즐겁게', icon: 'leaf-outline' },
  { id: 'weekend', title: '주말농장', description: '주말마다 알차게 가꾸는 나만의 밭', icon: 'sunny-outline' },
  { id: 'farm', title: '전문 농장', description: '데이터 기반으로 농장을 관리', icon: 'analytics-outline' },
];

export default function OnboardingScreen() {
  const [selected, setSelected] = useState('weekend');
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.brand}><View style={styles.brandIcon}><Ionicons name="leaf" size={22} color={COLORS.green} /></View><Text style={styles.brandText}>GardenBuddy</Text></View>
        <Text style={styles.eyebrow}>나에게 맞는 농사 도우미</Text>
        <Text style={styles.title}>어떤 방식으로{ '\n' }가꾸고 계신가요?</Text>
        <Text style={styles.subtitle}>재배 환경을 선택하면 맞춤형 농사 정보를 준비해드려요.</Text>
        <View style={styles.options}>
          {environments.map((item) => {
            const active = selected === item.id;
            return <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setSelected(item.id)} style={[styles.option, active && styles.optionActive]}>
              <View style={[styles.optionIcon, active && styles.optionIconActive]}><Ionicons name={item.icon} size={23} color={active ? COLORS.green : COLORS.muted} /></View>
              <View style={styles.optionCopy}><Text style={styles.optionTitle}>{item.title}</Text><Text style={styles.optionDesc}>{item.description}</Text></View>
              <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={active ? COLORS.green : COLORS.line} />
            </Pressable>;
          })}
        </View>
        <View style={styles.bottom}><Pressable accessibilityRole="button" onPress={async () => { await AsyncStorage.setItem('gardenbuddy.environment', selected); router.replace('/(tabs)'); }} style={styles.button}><Text style={styles.buttonText}>가든 버디 시작하기</Text><Ionicons name="arrow-forward" size={18} color="white" /></Pressable><Text style={styles.footnote}>설정은 언제든 프로필에서 바꿀 수 있어요</Text></View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { flex: 1, paddingHorizontal: 24, paddingTop: 14, paddingBottom: 18 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 46 }, brandIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, brandText: { color: COLORS.ink, fontWeight: '800', fontSize: 17 }, eyebrow: { color: COLORS.green, fontSize: 13, fontWeight: '700', marginBottom: 12 }, title: { color: COLORS.ink, fontSize: 31, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 }, subtitle: { color: COLORS.muted, fontSize: 15, lineHeight: 23, marginTop: 12 }, options: { gap: 12, marginTop: 32 }, option: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, backgroundColor: 'white', gap: 13 }, optionActive: { borderColor: COLORS.green, backgroundColor: '#F4FAF5' }, optionIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.canvas, alignItems: 'center', justifyContent: 'center' }, optionIconActive: { backgroundColor: COLORS.greenLight }, optionCopy: { flex: 1 }, optionTitle: { color: COLORS.ink, fontWeight: '700', fontSize: 15 }, optionDesc: { color: COLORS.muted, fontSize: 12, marginTop: 4 }, bottom: { marginTop: 'auto' }, button: { height: 56, borderRadius: 17, backgroundColor: COLORS.green, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, buttonText: { color: 'white', fontSize: 15, fontWeight: '700' }, footnote: { color: COLORS.muted, textAlign: 'center', fontSize: 12, marginTop: 12 } });
