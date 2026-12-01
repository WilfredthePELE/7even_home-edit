import { Stack } from 'expo-router';
import { AuthProvider } from '@7even/shared';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FDFDFC' },
          animation: 'slide_from_right',
        }}
      />
    </AuthProvider>
  );
}
