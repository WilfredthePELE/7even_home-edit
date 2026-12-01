import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Badge, SectionHeader, theme, Booking } from '@7even/shared';
import { CalendarCheck, User, MapPin } from 'lucide-react-native';
import { api } from '@7even/shared';

const STATUS_VARIANT: Record<string, 'primary' | 'warning' | 'success' | 'outline'> = {
  pending: 'warning',
  confirmed: 'success',
  cancelled: 'outline',
};

const STATUS_COLORS: Record<string, string> = {
  pending: theme.colors.amber,
  confirmed: theme.colors.emerald,
  cancelled: theme.colors.muted,
};

export default function HostBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState('');

  useEffect(() => {
    api.getHostBookings()
      .then(setBookings)
      .catch(e=>setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {error&&<Text style={{color:theme.colors.danger}}>{error}</Text>}
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Bookings</Text>
          <Text style={styles.subtitle}>Manage guest reservations</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : bookings.length === 0 ? (
        <Card style={styles.emptyCard}>
          <CalendarCheck color={theme.colors.muted} size={64} style={{ alignSelf: 'center', marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No bookings yet</Text>
          <Text style={styles.emptySubtitle}>
            When guests book your properties, their reservations will appear here.
          </Text>
        </Card>
      ) : (
        <>
          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{bookings.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {bookings.filter((b) => b.status === 'confirmed').length}
              </Text>
              <Text style={styles.statLabel}>Confirmed</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {bookings.filter((b) => b.status === 'pending').length}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>

          {/* Bookings List */}
          <View style={styles.bookingsList}>
            {bookings.map((booking) => (
              <Card key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingContent}>
                  {/* Property Thumbnail */}
                  <View style={styles.thumbnailContainer}>
                    {booking.property?.images?.[0] ? (
                      <Image
                        source={{ uri: booking.property.images[0] }}
                        style={styles.thumbnail}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.thumbnailPlaceholder}>
                        <MapPin color={theme.colors.muted} size={20} />
                      </View>
                    )}
                  </View>

                  {/* Booking Details */}
                  <View style={styles.bookingDetails}>
                    <View style={styles.bookingHeader}>
                      <Text style={styles.propertyTitle} numberOfLines={1}>
                        {booking.property?.title ?? 'Property'}
                      </Text>
                      <Badge
                        label={booking.status}
                        variant={STATUS_VARIANT[booking.status] || 'primary'}
                      />
                    </View>

                    <View style={styles.guestInfo}>
                      <User color={theme.colors.muted} size={14} />
                      <Text style={styles.guestText}>
                        {booking.guests} guest{booking.guests > 1 ? 's' : ''}
                      </Text>
                    </View>

                    <View style={styles.dateInfo}>
                      <CalendarCheck color={theme.colors.muted} size={14} />
                      <Text style={styles.dateText}>
                        {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
                      </Text>
                    </View>

                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Total</Text>
                      <Text style={styles.price}>₦{booking.totalPrice?.toLocaleString()}</Text>
                    </View>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        </>
      )}

      {/* Bottom spacing */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: theme.font.black,
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: theme.colors.muted,
    marginTop: 2,
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 16,
    marginBottom: 20,
    ...theme.shadow.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: theme.colors.border,
  },
  statValue: {
    fontSize: 20,
    fontWeight: theme.font.black,
    color: theme.colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bookingsList: {
    gap: 12,
  },
  bookingCard: {
    padding: 0,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 4,
  },
  bookingContent: {
    flexDirection: 'row',
  },
  thumbnailContainer: {
    width: 100,
    height: 100,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingDetails: {
    flex: 1,
    padding: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  propertyTitle: {
    fontSize: 14,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    flex: 1,
    marginRight: 8,
  },
  guestInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  guestText: {
    fontSize: 12,
    color: theme.colors.muted,
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  dateText: {
    fontSize: 12,
    color: theme.colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  price: {
    fontSize: 14,
    fontWeight: theme.font.medium,
    color: theme.colors.primary,
  },
});
