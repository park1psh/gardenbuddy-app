import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '@/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { GardenProvider } from '@/context/GardenContext';
import { useEffect } from 'react';
import { router, useSegments } from 'expo-router';

function NavigationGuard() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === 'auth';
    if (!user && !inAuth) router.replace('/auth');
    else if (user && inAuth) router.replace('/');
  }, [user, loading, segments]);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.canvas } }}>
    <Stack.Screen name="index" /><Stack.Screen name="auth" /><Stack.Screen name="onboarding" /><Stack.Screen name="(tabs)" /><Stack.Screen name="environment" /><Stack.Screen name="weather" />
  </Stack>;
}
export default function RootLayout() {
  return (
    <AuthProvider><GardenProvider><SafeAreaProvider><StatusBar style="dark" /><NavigationGuard /></SafeAreaProvider></GardenProvider></AuthProvider>
  );
}
