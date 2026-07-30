import { Stack } from 'expo-router';

// Minimal layout — app uses flat stack navigation, not tabs.
// (tabs)/index.tsx redirects immediately to /lock.
export default function TabsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
