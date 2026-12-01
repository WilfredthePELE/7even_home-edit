import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api, theme, Booking, Card } from '@7even/shared';

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  pending: { bg: theme.colors.amber, text: '#fff' },
  confirmed: { bg: theme.colors.emerald, text: '#fff' },
  cancelled: { bg: theme.colors.danger, text: '#fff' },
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
};

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <View style={[styles.statusBadge, { backgroundColor: style.bg }]}>
      <Text style={[styles.statusBadgeText, { color: style.text }]}>
        {STATUS_LABELS[status] || status}
      </Text>
    </View>
  );
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function BookingCard({ booking }: { booking: Booking }) {
  const router = useRouter();
  const property = booking.property;
  const imageUrl = property?.images?.[0];
  const statusVariant = STATUS_STYLES[booking.status] ? booking.status : 'pending';

  return (
    <Card style={styles.card} onPress={() => router.push(`/listing/${property?.id || booking.propertyId}` as any)}>
      <View style={styles.cardContent}>
        {/* Image Thumbnail */}
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.thumbnail} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
            <Text style={styles.thumbnailPlaceholderText}>🏠</Text>
          </View>
        )}

        {/* Info */}
        <View style={styles.info}>
          <View style={styles.infoHeader}>
            <Text style={styles.propertyTitle} numberOfLines={1}>
              {property?.title || 'Property'}
            </Text>
            <StatusBadge status={booking.status} />
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaIcon}>📅</Text>
            <Text style={styles.metaText}>
              {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaIcon}>💰</Text>
            <Text style={styles.priceText}>₦{booking.totalPrice?.toLocaleString()}</Text>
          </View>

          {property?.neighborhood ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaIcon}>📍</Text>
              <Text style={styles.metaText} numberOfLines={1}>
                {property.neighborhood}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

export default function BookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    try {
      const data = await api.getBookings();
      setBookings(data);
    } catch (err) {
      // silently fail
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBookings();
  }, [loadBookings]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.heading}>My Stays</Text>
            <Text style={styles.subheading}>View your current bookings and upcoming check-ins</Text>
          </View>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading your bookings...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>📅</Text>
            </View>
            <Text style={styles.emptyTitle}>No Bookings Yet</Text>
            <Text style={styles.emptySubtitle}>
              Browse available apartments and book your next stay.
            </Text>
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => router.push('/(tabs)/search' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.ctaText}>Browse Apartments</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={bookings}
            keyExtractor={(b) => b.id}
            scrollEnabled={false}
            renderItem={({ item }) => <BookingCard booking={item} />}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  statusBadge:{borderRadius:8,paddingHorizontal:8,paddingVertical:4},
  statusBadgeText:{fontSize:11,fontWeight:'600'},
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  backIcon: {
    fontSize: 18,
    color: theme.colors.text,
    fontWeight: theme.font.bold,
  },
  headerText: {
    flex: 1,
  },
  heading: {
    fontSize: 28,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: 13,
    color: theme.colors.muted,
    marginTop: 4,
  },
  card: {
    marginBottom: 12,
    padding: 0,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.md,
  },
  thumbnailPlaceholder: {
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailPlaceholderText: {
    fontSize: 28,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  propertyTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaIcon: {
    fontSize: 12,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.muted,
    fontWeight: theme.font.medium,
  },
  priceText: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: theme.font.bold,
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
  },
  loadingText: {
    color: theme.colors.muted,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyIconText: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.muted,
    textAlign: 'center',
    marginBottom: 24,
  },
  ctaButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: theme.radius.md,
  },
  ctaText: {
    color: '#fff',
    fontWeight: theme.font.bold,
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
