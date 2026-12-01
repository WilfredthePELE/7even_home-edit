import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { api } from '@7even/shared';
import { theme, Property } from '@7even/shared';
import { PropertyCard, Button, Badge, SectionHeader } from '@7even/shared';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getProperties()
      .then(d => setProperties(d.slice(0, 8)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Section */}
      <View style={styles.hero}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80' }}
          style={styles.heroImage}
        />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <Text style={styles.heroEyebrow}>PREMIUM SHORTLETS</Text>
          <Text style={styles.heroTitle}>Stay in the{'\n'}heart of PH</Text>
          <Text style={styles.heroSubtitle}>Premium shortlet apartments in Port Harcourt</Text>
          <View style={styles.heroButtons}>
            <Button label="Shortlets" onPress={() => router.push('/search?type=short-term')} variant="primary" />
            <Button label="Long-term" onPress={() => router.push('/search?type=long-term')} variant="outline" />
          </View>
        </View>
      </View>

      {/* Featured Properties */}
      <View style={styles.section}>
        <SectionHeader
          title="Fresh apartments, ready when you are."
          subtitle="New Listings"
          actionLabel="See All Listings"
          onAction={() => router.push('/(tabs)/search')}
        />
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={{ color: theme.colors.muted }}>Loading...</Text>
          </View>
        ) : properties.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No properties listed yet — add some from the admin panel.</Text>
          </View>
        ) : (
          properties.map(prop => (
            <PropertyCard
              key={prop.id}
              property={prop}
              onPress={() => router.push(`/listing/${prop.id}`)}
            />
          ))
        )}
      </View>

      {/* Become a Host */}
      <View style={styles.hostCTA}>
        <Text style={styles.hostTitle}>Earn with your <Text style={{ fontStyle: 'italic', opacity: 0.9 }}>rental property</Text> today.</Text>
        <Text style={styles.hostSubtitle}>We take care of the guests, cleaning, and maintenance. You sit back and earn from your property.</Text>
        <Button label="Join our Hosting Network" onPress={() => router.push('/become-host')} variant="primary" />
      </View>

      {/* Social Media */}
      <View style={styles.section}>
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Text style={styles.socialEyebrow}>@7EVENHOMES — FOLLOW US</Text>
          <Text style={styles.socialTitle}>See what we're up to.</Text>
        </View>
        <View style={styles.socialGrid}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <View key={i} style={styles.socialImage}>
              <Text style={{ color: theme.colors.muted, fontSize: 10 }}>photo</Text>
            </View>
          ))}
        </View>
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Button label="Follow our Journey" onPress={() => {}} variant="ghost" />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  hero: {
    height: 400,
    position: 'relative',
    justifyContent: 'flex-end',
  },
  heroImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  heroContent: {
    position: 'relative',
    padding: 24,
    paddingBottom: 40,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 40,
    fontWeight: theme.font.medium,
    color: '#fff',
    lineHeight: 44,
    marginBottom: 12,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 24,
  },
  heroButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  section: {
    padding: 24,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.muted,
    textAlign: 'center',
  },
  hostCTA: {
    backgroundColor: theme.colors.primary,
    padding: 40,
    gap: 16,
  },
  hostTitle: {
    fontSize: 28,
    fontWeight: theme.font.medium,
    color: '#fff',
    lineHeight: 36,
  },
  hostSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
  },
  socialEyebrow: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  socialTitle: {
    fontSize: 24,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  socialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  socialImage: {
    width: (width - 72) / 3,
    aspectRatio: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
