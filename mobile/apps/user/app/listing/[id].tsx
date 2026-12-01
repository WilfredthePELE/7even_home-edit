import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, ImageBackground, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { api, theme, Property } from '@7even/shared';
import { WebView } from 'react-native-webview';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

export default function ListingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.getProperty(String(id))
      .then((p) => setProperty(p))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!property) {
    return (
      <View style={styles.center}>
        <StatusBar style="dark" />
        <Text style={{ color: theme.colors.muted }}>Property not found</Text>
      </View>
    );
  }

  const heroImage = property.images?.[0];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Image with Gradient Overlay and Back Button */}
        <View style={styles.heroContainer}>
          {heroImage ? (
            <ImageBackground source={{ uri: heroImage }} style={styles.heroImage} resizeMode="cover">
              <View style={styles.heroOverlay} />
            </ImageBackground>
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}>
              <Text style={{ color: theme.colors.muted }}>No image</Text>
            </View>
          )}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        </View>

        {/* Title, Neighborhood, Price, Rating */}
        <View style={styles.headerSection}>
          <Text style={styles.title}>{property.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.neighborhood}>{property.neighborhood}</Text>
            <Text style={styles.dotSeparator}>·</Text>
            <Text style={styles.rating}>★ {property.rating?.toFixed(2) || 'New'}</Text>
          </View>
          <Text style={styles.price}>₦{property.price.toLocaleString()}</Text>
          <Text style={styles.priceSub}>/ month</Text>
        </View>

        {/* Property Details */}
        <View style={styles.card}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailValue}>{property.beds}</Text>
              <Text style={styles.detailLabel}>BEDROOMS</Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailItem}>
              <Text style={styles.detailValue}>{property.baths}</Text>
              <Text style={styles.detailLabel}>BATHROOMS</Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailItem}>
              <Text style={styles.detailValue}>{property.sqft ? property.sqft.toLocaleString() : '—'}</Text>
              <Text style={styles.detailLabel}>SQFT AREA</Text>
            </View>
          </View>
        </View>

        {/* Amenities Grid with Emoji Icons */}
        {property.amenities && property.amenities.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What this place offers</Text>
            <View style={styles.amenitiesGrid}>
              {property.amenities.map((amenity, idx) => {
                const icons: Record<string, string> = {
                  'WiFi': '📶',
                  'Air Conditioning': '❄️',
                  'Kitchen': '🍳',
                  'Washer': '🧺',
                  'Dryer': '💨',
                  'Parking': '🅿️',
                  'Pool': '🏊',
                  'Gym': '💪',
                  'Hot Tub': '🛁',
                  'Balcony': '🌅',
                  'Garden': '🌿',
                  'BBQ': '🍖',
                  'Fireplace': '🔥',
                  'TV': '📺',
                  'Elevator': '🛗',
                  'Security': '🛡️',
                  'Pet Friendly': '🐾',
                  'Smoke Alarm': '🚨',
                  '24/7 Power': '⚡',
                  'Water Filter': '💧',
                  'Washing Machine': '🧺',
                  'Security Gate': '🔐',
                  'Furnished': '🛋️',
                  'Power': '⚡',
                  'AC': '❄️',
                };
                return (
                  <View key={idx} style={styles.amenityCard}>
                    <Text style={styles.amenityIcon}>{icons[amenity] || '✓'}</Text>
                    <Text style={styles.amenityLabel}>{amenity}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Description Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About This Property</Text>
          <Text style={styles.description}>
            {property.description || 'Experience premium living in this beautifully designed property. Modern amenities, spacious rooms, and a prime location make this the perfect choice for your stay in Port Harcourt.'}
          </Text>
        </View>

        {/* Highlights Section (Dynamic Bullets) */}
        {property.highlights && property.highlights.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Highlights</Text>
            <View style={styles.highlightsContainer}>
              {property.highlights.map((highlight, idx) => (
                <View key={idx} style={styles.highlightItem}>
                  <Text style={styles.highlightBullet}>•</Text>
                  <Text style={styles.highlightText}>{highlight}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Google Map Embed Section */}
        {property.location && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={styles.mapContainer}>
              <WebView
                source={{
                  uri: `https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d12000!2d${property.location.lng}!3d${property.location.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sng!4v1`,
                }}
                style={styles.map}
                startInLoadingState
              />
            </View>
          </View>
        )}

        {/* Bottom spacing for fixed button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Book Stay Button at Bottom */}
      <View style={styles.bookButtonContainer}>
        <TouchableOpacity
          style={styles.bookButton}
          onPress={() => router.push(`/checkout/${property.id}` as any)}
        >
          <Text style={styles.bookButtonText}>Book Stay</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scrollView: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
  heroContainer: {
    width: '100%',
    height: 300,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  backButtonText: {
    fontSize: 20,
    color: theme.colors.text,
    fontWeight: '700',
  },
  headerSection: {
    padding: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.text,
    textTransform: 'uppercase',
    letterSpacing: -0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  neighborhood: {
    fontSize: 14,
    color: theme.colors.muted,
    fontWeight: '500',
  },
  dotSeparator: {
    fontSize: 14,
    color: theme.colors.muted,
    marginHorizontal: 8,
  },
  rating: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '700',
  },
  price: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.primary,
    marginTop: 12,
  },
  priceSub: {
    fontSize: 13,
    color: theme.colors.muted,
    marginTop: 2,
  },
  card: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: 16,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.muted,
    marginTop: 4,
    letterSpacing: 1,
  },
  detailDivider: {
    width: 1,
    height: 30,
    backgroundColor: theme.colors.border,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 12,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 4,
  },
  amenityIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  amenityLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: theme.colors.text,
  },
  description: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 22,
  },
  highlightsContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  highlightBullet: {
    fontSize: 16,
    color: theme.colors.primary,
    marginRight: 10,
    lineHeight: 22,
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 22,
  },
  mapContainer: {
    height: 250,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  map: {
    flex: 1,
  },
  bookButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.bg,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    ...theme.shadow.lg,
  },
  bookButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    ...theme.shadow.md,
  },
  bookButtonText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.5,
  },
});
