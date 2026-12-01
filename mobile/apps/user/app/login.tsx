import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Card, Button, Input, useAuth } from '@7even/shared';

const LOGO_URI = 'https://raw.githubusercontent.com/nousresearch/hermes-agent/main/assets/7even-logo.png';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Sign in failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>7</Text>
          </View>
          <Text style={styles.logoLabel}>7even Homes</Text>
          <Text style={styles.tagline}>Find your next stay</Text>
        </View>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Welcome back</Text>
          <Text style={styles.cardSubtitle}>Sign in to continue</Text>

          <Text style={styles.inputLabel}>Email</Text>
          <Input
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.inputSpacer}
          />

          <Text style={styles.inputLabel}>Password</Text>
          <Input
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.inputSpacer}
          />

          <Button
            label="Sign In"
            onPress={onSubmit}
            loading={loading}
            style={styles.submitBtn}
          />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            label="Continue with Google"
            variant="outline"
            onPress={() => Alert.alert('Coming soon', 'Google sign-in will be available soon.')}
            style={styles.googleBtn}
          />
        </Card>

        <TouchableOpacity
          style={styles.registerLink}
          onPress={() => router.push('/register' as any)}
          activeOpacity={0.7}
        >
          <Text style={styles.registerText}>
            New here? <Text style={styles.registerTextBold}>Create an account</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...theme.shadow.md,
  },
  logoText: {
    fontSize: 32,
    fontWeight: theme.font.black,
    color: '#fff',
  },
  logoLabel: {
    fontSize: 22,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13,
    color: theme.colors.muted,
    marginTop: 4,
  },
  card: {
    padding: 24,
    gap: 0,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    fontSize: 13,
    color: theme.colors.muted,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  inputSpacer: {
    marginBottom: 16,
  },
  submitBtn: {
    marginTop: 4,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: theme.colors.muted,
    paddingHorizontal: 12,
    fontWeight: theme.font.medium,
  },
  googleBtn: {
    marginTop: 0,
  },
  registerLink: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  registerText: {
    fontSize: 14,
    color: theme.colors.muted,
  },
  registerTextBold: {
    color: theme.colors.primary,
    fontWeight: theme.font.bold,
  },
});
