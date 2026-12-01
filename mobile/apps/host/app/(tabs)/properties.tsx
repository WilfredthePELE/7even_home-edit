import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button, Badge, PropertyCard, SectionHeader, theme, Property } from '@7even/shared';
import { Plus, Building2 } from 'lucide-react-native';
import { api } from '@7even/shared';

const STATUS_VARIANT: Record<string, 'primary' | 'warning' | 'success' | 'outline'> = {
  draft: 'outline',
  pending: 'warning',
  Active: 'success',
  approved: 'success',
};

const STATUS_COLORS: Record<string, string> = {
  draft: theme.colors.muted,
  pending: theme.colors.amber,
  Active: theme.colors.emerald,
  approved: theme.colors.emerald,
};

export default function HostPropertiesScreen() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getHostProperties()
      .then(setProperties)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header with Add Button */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Properties</Text>
          <Text style={styles.subtitle}>Manage your listings</Text>
        </View>
        <Button
          label="Add Property"
          onPress={() => router.push('/property/new' as any)}
          icon={<Plus color="#fff" size={18} />}
          style={styles.addButton}
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : properties.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Building2 color={theme.colors.muted} size={64} style={{ alignSelf: 'center', marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No properties yet</Text>
          <Text style={styles.emptySubtitle}>
            Start hosting by adding your first property listing.
          </Text>
          <Button
            label="Add Your First Property"
            onPress={() => router.push('/property/new' as any)}
            style={styles.emptyButton}
          />
        </Card>
      ) : (
        <>
          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{properties.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {properties.filter((p) => p.status === 'Active' || p.status === 'approved').length}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {properties.filter((p) => p.status === 'draft').length}
              </Text>
              <Text style={styles.statLabel}>Draft</Text>
            </View>
          </View>

          {/* Properties Grid */}
          <View style={styles.propertiesGrid}>
            {properties.map((property) => (
              <Card key={property.id} style={styles.propertyCard} onPress={() => router.push(`/property/${property.id}` as any)}>
                {/* Image / Status */}
                <View style={styles.imageContainer}>
                  <View style={styles.imagePlaceholder}>
                    <Building2 color={theme.colors.muted} size={32} />
                  </View>
                  <Badge
                    label={property.status}
                    variant={STATUS_VARIANT[property.status] || 'primary'}
                    style={styles.statusBadge}
                  />
                </View>

                {/* Info */}
                <View style={styles.propertyInfo}>
                  <Text style={styles.propertyNeighborhood}>{property.neighborhood}</Text>
                  <Text style={styles.propertyTitle} numberOfLines={1}>{property.title}</Text>
                  <View style={styles.propertyMeta}>
                    <Text style={styles.metaText}>{property.beds} bed</Text>
                    <Text style={styles.metaDot}>·</Text>
                    <Text style={styles.metaText}>{property.baths} bath</Text>
                    <Text style={styles.metaDot}>·</Text>
                    <Text style={styles.metaText}>{property.type}</Text>
                  </View>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>Lease</Text>
                    <Text style={styles.price}>₦{property.price?.toLocaleString()}<Text style={styles.perMonth}>/MO</Text></Text>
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
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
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
    marginBottom: 8,
  },
  emptyButton: {
    marginTop: 16,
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
  propertiesGrid: {
    gap: 12,
  },
  propertyCard: {
    overflow: 'hidden',
    padding: 0,
    borderWidth: 1,
    marginBottom: 4,
  },
  imageContainer: {
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.card,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  propertyInfo: {
    padding: 16,
  },
  propertyNeighborhood: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    marginBottom: 8,
  },
  propertyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.muted,
  },
  metaDot: {
    fontSize: 12,
    color: theme.colors.muted,
    marginHorizontal: 6,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 12,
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
    fontSize: 16,
    fontWeight: theme.font.medium,
    color: theme.colors.primary,
  },
  perMonth: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
  },
});
