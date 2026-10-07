import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '@/theme';
import { useAuth } from '@/context/AuthContext';
export default function Index() {
  const { user, loading } = useAuth();
  const [destination, setDestination] = useState<'/(tabs)' | '/onboarding' | null>(null);
  useEffect(() => {
    if (loading) return;
    if (!user) { setDestination(null); return; }
    AsyncStorage.getItem('gardenbuddy.environment').then((value) => setDestination(value ? '/(tabs)' : '/onboarding')).catch(() => setDestination('/onboarding'));
  }, [user, loading]);
  if (!user && !loading) return <Redirect href="/auth" />;
  if (loading || !destination) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.canvas }}><ActivityIndicator color={COLORS.green} /></View>;
  return <Redirect href={destination} />;
}
