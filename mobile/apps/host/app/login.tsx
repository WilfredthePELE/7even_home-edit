import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth, theme, signInWithGoogle } from '@7even/shared';

export default function HostLoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)' as any);
    } catch (e: any) {
      Alert.alert('Sign in failed', e.message);
    } finally { setLoading(false); }
  };

  const onGoogle = async () => {
    try {
      await signInWithGoogle('7evenhomeshost');
    } catch (e: any) { Alert.alert('Google sign-in failed', e.message); }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.logo}>7even <Text style={styles.host}>Host</Text></Text>
        <Text style={styles.subtitle}>Manage your properties</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="host@example.com" placeholderTextColor={theme.colors.muted} />

        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={theme.colors.muted} />

        <TouchableOpacity style={styles.primary} onPress={onSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Sign In</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.google} onPress={onGoogle}>
          <Text style={styles.googleText}>Continue with Google</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.xl, padding: 28, gap: 12 },
  logo: { fontSize: 34, fontWeight: '900', color: theme.colors.emerald, textAlign: 'center' },
  host: { color: theme.colors.text },
  subtitle: { fontSize: 14, color: theme.colors.muted, textAlign: 'center', marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, color: theme.colors.muted },
  input: { backgroundColor: theme.colors.card, borderRadius: theme.radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: theme.colors.text },
  primary: { backgroundColor: theme.colors.emerald, borderRadius: theme.radius.md, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  google: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, paddingVertical: 13, alignItems: 'center' },
  googleText: { fontWeight: '700', color: theme.colors.text },
});
