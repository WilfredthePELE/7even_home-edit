import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { theme } from './theme';

interface State {
  error: Error | null;
}

/**
 * Catches any render/runtime error and shows it on screen instead of a
 * blank white screen. This lets us see the real crash on a physical device
 * (release builds hide the red box, so without this we just get a blank).
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('App crashed:', error, info);
  }

  render() {
    if (this.state.error) {
      const e = this.state.error;
      return (
        <ScrollView style={styles.container}>
          <Text style={styles.title}>App crashed on launch</Text>
          <Text style={styles.msg}>{e.message}</Text>
          <Text style={styles.stack}>{e.stack}</Text>
        </ScrollView>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a0000', padding: 20, paddingTop: 60 },
  title: { color: '#ff5555', fontSize: 18, fontWeight: '800', marginBottom: 12 },
  msg: { color: '#ffaaaa', fontSize: 14, marginBottom: 12 },
  stack: { color: '#ff8888', fontSize: 11, fontFamily: 'monospace' },
});
