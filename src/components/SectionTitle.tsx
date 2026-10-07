import { Pressable, View, Text, StyleSheet } from 'react-native';
import { COLORS } from '@/theme';
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.row}>
    <Text style={styles.title}>{title}</Text>
    {action && onAction ? <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction} style={styles.actionButton}><Text style={styles.actionButtonText}>{action}</Text></Pressable> : action ? <Text style={styles.meta}>{action}</Text> : null}
  </View>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }, title: { fontSize: 18, fontWeight: '800', color: COLORS.ink }, meta: { fontSize: 10, color: COLORS.muted, fontWeight: '700' }, actionButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 9, borderRadius: 10, backgroundColor: COLORS.greenLight }, actionButtonText: { fontSize: 10, color: COLORS.greenDark, fontWeight: '900' } });
