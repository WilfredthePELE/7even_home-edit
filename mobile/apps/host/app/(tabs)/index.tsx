import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, Card, Button, Badge, PropertyCard, SectionHeader, theme, Property, Booking } from '@7even/shared';
import { Building2, CalendarCheck, DollarSign, Plus, TrendingUp, Eye, Star } from 'lucide-react-native';
import { api } from '@7even/shared';

const { width } = Dimensions.get('window');

export default function HostDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getHostProperties().catch(() => []),
      api.getHostBookings().catch(() => []),
    ])
      .then(([props, bks]) => {
        setProperties(props);
        setBookings(bks);
      })
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.fullName?.split(' ')[0] ?? 'Host';
  const totalEarnings = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  const stats = [
    { label: 'Properties', value: properties.length.toString(), icon: Building2, color: theme.colors.primary },
    { label: 'Bookings', value: bookings.length.toString(), icon: CalendarCheck, color: theme.colors.emerald },
    { label: 'Earnings', value: `₦${totalEarnings.toLocaleString()}`, icon: DollarSign, color: theme.colors.amber },
  ];

  const recentProperties = properties.slice(0, 3);

  const quickActions = [
    { label: 'Add Property', icon: Plus, onPress: () => router.push('/property/new' as any) },
    { label: 'View Bookings', icon: Eye, onPress: () => router.push('/(tabs)/bookings' as any) },
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome Back</Text>
          <Text style={styles.nameText}>{firstName}</Text>
        </View>
        <TouchableOpacity
          style={styles.avatar}
          onPress={() => router.push('/(tabs)/profile' as any)}
        >
          <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        {stats.map((stat) => (
          <Card key={stat.label} style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: stat.color + '15' }]}>
              <stat.icon color={stat.color} size={20} />
            </View>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </Card>
        ))}
      </View>

      {/* Quick Actions */}
      <SectionHeader title="Quick Actions" />
      <View style={styles.quickActionsGrid}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.label}
            style={styles.quickActionCard}
            onPress={action.onPress}
            activeOpacity={0.7}
          >
            <View style={styles.quickActionIcon}>
              <action.icon color={theme.colors.primary} size={22} />
            </View>
            <Text style={styles.quickActionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Properties */}
      <View style={styles.sectionHeaderRow}>
        <SectionHeader title="Recent Properties" actionLabel="View All" onAction={() => router.push('/(tabs)/properties' as any)} />
      </View>

      {recentProperties.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Building2 color={theme.colors.muted} size={48} style={{ alignSelf: 'center', marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No properties yet</Text>
          <Text style={styles.emptySubtitle}>Add your first property to start hosting</Text>
          <Button
            label="Add Property"
            onPress={() => router.push('/property/new' as any)}
            style={{ marginTop: 16 }}
          />
        </Card>
      ) : (
        <View style={styles.propertiesList}>
          {recentProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onPress={() => router.push(`/property/${property.id}` as any)}
              layout="horizontal"
            />
          ))}
        </View>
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
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  welcomeText: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  nameText: {
    fontSize: 24,
    fontWeight: theme.font.black,
    color: theme.colors.text,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: theme.font.black,
    color: '#fff',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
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
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    marginTop: 8,
    marginBottom: 0,
  },
  propertiesList: {
    marginTop: 8,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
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
  },
});
