import { Stack } from 'expo-router';
import { AlertProvider } from '@/template';

export default function RootLayout() {
  return (
    <AlertProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register-tenant" />
        <Stack.Screen name="register-landlord" />
        <Stack.Screen name="(tenant)" />
        <Stack.Screen name="(landlord)" />
        <Stack.Screen name="property/[id]" options={{ headerShown: true, title: 'Detalhes do Imóvel' }} />
        <Stack.Screen name="chat/[id]" options={{ headerShown: true, title: 'Chat' }} />
      </Stack>
    </AlertProvider>
  );
}
