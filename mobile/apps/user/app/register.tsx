import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { theme, Card, Button, Input, useAuth } from '@7even/shared';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!name.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please re-enter your password.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUp(email, password, name);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Sign up failed', e.message);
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
          <Text style={styles.tagline}>Create your account</Text>
        </View>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Get started</Text>
          <Text style={styles.cardSubtitle}>Join thousands of guests finding their perfect stay</Text>

          <Text style={styles.inputLabel}>Full Name</Text>
          <Input
            placeholder="Jane Doe"
            value={name}
            onChangeText={setName}
            style={styles.inputSpacer}
          />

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
            placeholder="Min 8 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.inputSpacer}
          />

          <Text style={styles.inputLabel}>Confirm Password</Text>
          <Input
            placeholder="Re-enter password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            style={styles.inputSpacer}
          />

          <Button
            label="Create Account"
            onPress={onSubmit}
            loading={loading}
            style={styles.submitBtn}
          />
        </Card>

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => router.push('/login' as any)}
          activeOpacity={0.7}
        >
          <Text style={styles.loginText}>
            Already have an account? <Text style={styles.loginTextBold}>Sign in</Text>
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
  loginLink: {
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  loginText: {
    fontSize: 14,
    color: theme.colors.muted,
  },
  loginTextBold: {
    color: theme.colors.primary,
    fontWeight: theme.font.bold,
  },
});
