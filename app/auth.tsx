import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { COLORS } from '@/theme';

export default function AuthScreen() {
  const { signIn, signUp, continueAsDemo, configured, loading } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);
  const submit = async () => {
    setError(''); setNotice('');
    if (!email.includes('@')) { setError('이메일 주소를 확인해 주세요.'); return; }
    if (password.length < 6) { setError('비밀번호는 6자 이상 입력해 주세요.'); return; }
    setBusy(true);
    try {
      if (mode === 'login') {
        const message = await signIn(email, password);
        if (message) setError(message); else router.replace('/');
      } else {
        const result = await signUp(email, password);
        if (result.error) setError(result.error);
        else if (result.confirmationRequired) setNotice('가입 확인 메일을 보냈어요. 이메일 인증 후 로그인해 주세요.');
        else { setNotice('가입이 완료됐어요!'); router.replace('/'); }
      }
    } catch (e) { setError(e instanceof Error ? e.message : '요청을 처리하지 못했어요.'); }
    finally { setBusy(false); }
  };
  const startDemo = async () => {
    setError(''); setNotice(''); setDemoBusy(true);
    try { await continueAsDemo(); router.replace('/'); }
    catch { setError('체험 모드를 시작하지 못했어요. 앱을 다시 열어 주세요.'); }
    finally { setDemoBusy(false); }
  };
  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
    <View style={styles.hero}><View style={styles.logo}><Ionicons name="leaf" size={28} color={COLORS.greenDark} /></View><View style={styles.sparkle}><Text style={styles.sparkleText}>✦</Text></View><Text style={styles.brand}>Garden<Text style={{ color: COLORS.green }}>Buddy</Text></Text><Text style={styles.tagline}>오늘의 작은 돌봄이{ '\n' }내일의 풍성한 수확으로</Text><View style={styles.leaves}><Text style={styles.leaf}>🌱</Text><Text style={styles.leaf2}>🍅</Text><Text style={styles.leaf3}>🌼</Text></View></View>
    <View style={styles.card}><View style={styles.switcher}><Pressable onPress={() => { setMode('login'); setError(''); setNotice(''); }} style={[styles.switch, mode === 'login' && styles.switchOn]}><Text style={[styles.switchText, mode === 'login' && styles.switchTextOn]}>로그인</Text></Pressable><Pressable onPress={() => { setMode('signup'); setError(''); setNotice(''); }} style={[styles.switch, mode === 'signup' && styles.switchOn]}><Text style={[styles.switchText, mode === 'signup' && styles.switchTextOn]}>회원가입</Text></Pressable></View>
      <Text style={styles.heading}>{mode === 'login' ? '다시 만나 반가워요!' : '가드너로 함께해요'}</Text><Text style={styles.caption}>{mode === 'login' ? '작물의 오늘을 확인해 볼까요?' : '이메일로 간편하게 시작해요.'}</Text>
      <Text style={styles.label}>이메일</Text><View style={styles.inputWrap}><Ionicons name="mail-outline" size={18} color={COLORS.muted} /><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" placeholderTextColor="#A4AEA6" style={styles.input} /></View>
      <Text style={styles.label}>비밀번호</Text><View style={styles.inputWrap}><Ionicons name="lock-closed-outline" size={18} color={COLORS.muted} /><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="6자 이상 입력" placeholderTextColor="#A4AEA6" style={styles.input} /></View>
      {error ? <Text style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable onPress={submit} disabled={busy || loading} style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}>{busy || loading ? <ActivityIndicator color="white" /> : <><Text style={styles.buttonText}>{mode === 'login' ? '로그인' : '무료로 가입하기'}</Text><Ionicons name="arrow-forward" size={18} color="white" /></>}</Pressable>
      {!configured ? <><View style={styles.demo}><Ionicons name="information-circle" size={15} color={COLORS.violet} /><Text style={styles.demoText}>아직 이메일 계정 서버가 연결되지 않았어요. 아래 체험 모드로 바로 앱을 사용할 수 있어요.</Text></View><Pressable onPress={startDemo} disabled={demoBusy || loading} style={styles.demoButton}>{demoBusy ? <ActivityIndicator color={COLORS.greenDark} /> : <><Text style={styles.demoButtonText}>가입 없이 체험하기</Text><Text style={styles.demoButtonHint}>데이터는 이 기기에 저장돼요</Text></>}</Pressable></> : null}
    </View>
    <Text style={styles.footer}>함께 심고, 함께 키우는 즐거움</Text>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.canvas }, scroll: { flexGrow: 1, paddingHorizontal: 23, paddingTop: 20, paddingBottom: 18 }, hero: { height: 255, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8F8E6', borderRadius: 30, overflow: 'hidden', marginBottom: 18 }, logo: { width: 56, height: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.lime, transform: [{ rotate: '-8deg' }] }, sparkle: { position: 'absolute', top: 34, right: 54 }, sparkleText: { color: '#E9A82F', fontSize: 24 }, brand: { color: COLORS.ink, fontSize: 22, fontWeight: '900', marginTop: 10 }, tagline: { color: COLORS.greenDark, textAlign: 'center', fontSize: 13, lineHeight: 19, fontWeight: '600', marginTop: 5 }, leaves: { position: 'absolute', width: '100%', height: '100%' }, leaf: { position: 'absolute', left: 26, bottom: 31, fontSize: 27, transform: [{ rotate: '-20deg' }] }, leaf2: { position: 'absolute', right: 26, bottom: 24, fontSize: 29 }, leaf3: { position: 'absolute', right: 57, top: 26, fontSize: 23 }, card: { backgroundColor: 'white', borderRadius: 24, borderWidth: 1, borderColor: COLORS.line, padding: 19 }, switcher: { flexDirection: 'row', gap: 5, padding: 4, borderRadius: 14, backgroundColor: COLORS.canvas }, switch: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 }, switchOn: { backgroundColor: 'white', shadowColor: '#294A2B', shadowOpacity: 0.08, shadowRadius: 7, elevation: 2 }, switchText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' }, switchTextOn: { color: COLORS.greenDark }, heading: { color: COLORS.ink, fontSize: 19, fontWeight: '900', marginTop: 18 }, caption: { color: COLORS.muted, fontSize: 11, marginTop: 4, marginBottom: 15 }, label: { color: COLORS.ink, fontSize: 11, fontWeight: '800', marginBottom: 7, marginTop: 10 }, inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 48, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', borderRadius: 14, paddingHorizontal: 12 }, input: { flex: 1, fontSize: 12, color: COLORS.ink }, button: { height: 50, borderRadius: 15, backgroundColor: COLORS.green, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 }, buttonText: { color: 'white', fontSize: 13, fontWeight: '800' }, error: { color: '#C64C38', fontSize: 11, marginTop: 9, lineHeight: 16 }, notice: { color: COLORS.greenDark, backgroundColor: COLORS.greenLight, fontSize: 11, marginTop: 9, padding: 9, borderRadius: 10, lineHeight: 16 }, demo: { flexDirection: 'row', gap: 7, padding: 10, borderRadius: 12, backgroundColor: COLORS.lavender, marginTop: 12 }, demoText: { flex: 1, color: '#5C4A8A', fontSize: 10, lineHeight: 15 }, demoButton: { minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: COLORS.green, backgroundColor: '#F3FAF1', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, paddingHorizontal: 10 }, demoButtonText: { color: COLORS.greenDark, fontSize: 12, fontWeight: '800' }, demoButtonHint: { color: COLORS.muted, fontSize: 10 }, footer: { color: COLORS.muted, textAlign: 'center', fontSize: 10, marginTop: 'auto', paddingTop: 14 } });
