import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import { api, theme, Property, NEIGHBORHOODS, PROPERTY_TYPES } from '@7even/shared';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 12) / 2; // 12px gap between cards
const BED_OPTIONS = ['1+', '2+', '3+', '4+'];
const PRICE_OPTIONS = ['₦50K-₦150K', '₦150K-₦300K', '₦300K-₦500K', '₦500K+'];

// Price range mapping
const PRICE_RANGES: Record<string, [number, number | null]> = {
  '₦50K-₦150K': [50000, 150000],
  '₦150K-₦300K': [150000, 300000],
  '₦300K-₦500K': [300000, 500000],
  '₦500K+': [500000, null],
};

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [searchText, setSearchText] = useState('');
  const [neighborhood, setNeighborhood] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [beds, setBeds] = useState<number | null>(null);
  const [priceRange, setPriceRange] = useState<string | null>(null);
  const [results, setResults] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  const runSearch = useCallback(async () => {
    const [minPrice, maxPrice] = priceRange ? PRICE_RANGES[priceRange] ?? [null, null] : [null, null];

    try {
      const filters: any = {};
      if (searchText) filters.query = searchText;
      if (neighborhood) filters.neighborhood = neighborhood;
      if (type) filters.type = type;
      if (beds) filters.beds = beds;
      if (minPrice !== null) filters.minPrice = minPrice;
      if (maxPrice !== null) filters.maxPrice = maxPrice;

      const data = Object.keys(filters).length > 0
        ? await api.searchProperties(filters)
        : await api.getProperties();
      setResults(data);
    } catch {
      setResults([]);
    }
  }, [searchText, neighborhood, type, beds, priceRange]);

  // Initial load
  useEffect(() => {
    runSearch().finally(() => setLoading(false));
  }, []);

  // Debounced live search
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      runSearch().catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, neighborhood, type, beds, priceRange]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await runSearch();
    setRefreshing(false);
  }, [runSearch]);

  const handleSearch = () => {
    setSearchText(query);
    setShowFilters(true);
  };

  const activeFilterCount = [neighborhood, type, beds, priceRange].filter(Boolean).length;

  const clearAllFilters = () => {
    setNeighborhood(null);
    setType(null);
    setBeds(null);
    setPriceRange(null);
    setQuery('');
    setSearchText('');
  };

  return (
    <View style={styles.container}>
      {/* Top Search Bar */}
      <View style={styles.searchHeader}>
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search properties, neighborhoods…"
            placeholderTextColor={theme.colors.muted}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity
            style={styles.filterToggleBtn}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Text style={[styles.filterIcon, showFilters && styles.filterIconActive]}>
              ⊙
            </Text>
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Chips */}
      {showFilters && (
        <View style={styles.filtersSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chipsContainer}
          >
            {activeFilterCount > 0 && (
              <TouchableOpacity style={styles.clearChip} onPress={clearAllFilters}>
                <Text style={styles.clearChipText}>Clear all</Text>
              </TouchableOpacity>
            )}

            {/* Neighborhood Chips */}
            {NEIGHBORHOODS.map(n => (
              <TouchableOpacity
                key={`n-${n}`}
                style={[styles.chip, neighborhood === n && styles.chipActive]}
                onPress={() => setNeighborhood(neighborhood === n ? null : n)}
              >
                <Text style={[styles.chipText, neighborhood === n && styles.chipTextActive]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Type Chips */}
            {PROPERTY_TYPES.map(t => (
              <TouchableOpacity
                key={`t-${t}`}
                style={[styles.chip, type === t && styles.chipActive]}
                onPress={() => setType(type === t ? null : t)}
              >
                <Text style={[styles.chipText, type === t && styles.chipTextActive]}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Beds Chips */}
            {BED_OPTIONS.map(b => {
              const bedNum = parseInt(b);
              return (
                <TouchableOpacity
                  key={`b-${b}`}
                  style={[styles.chip, beds === bedNum && styles.chipActive]}
                  onPress={() => setBeds(beds === bedNum ? null : bedNum)}
                >
                  <Text style={[styles.chipText, beds === bedNum && styles.chipTextActive]}>
                    {b} Beds
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* Price Chips */}
            {PRICE_OPTIONS.map(p => (
              <TouchableOpacity
                key={`p-${p}`}
                style={[styles.chip, priceRange === p && styles.chipActive]}
                onPress={() => setPriceRange(priceRange === p ? null : p)}
              >
                <Text style={[styles.chipText, priceRange === p && styles.chipTextActive]}>
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Results Header */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {loading ? 'Searching…' : `${results.length} ${results.length === 1 ? 'Property' : 'Properties'} Found`}
        </Text>
        {!loading && results.length > 0 && activeFilterCount > 0 && (
          <Text style={styles.resultsFiltered}>filtered</Text>
        )}
      </View>

      {/* Loading Skeleton */}
      {loading ? (
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </View>
      ) : results.length === 0 ? (
        /* Empty State */
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🏠</Text>
          <Text style={styles.emptyTitle}>No properties found</Text>
          <Text style={styles.emptySubtitle}>
            Try adjusting your filters or search term to discover more homes.
          </Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={clearAllFilters}>
            <Text style={styles.emptyBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Property Grid */
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <PropertyGridCard
              property={item}
              onPress={() => router.push(`/listing/${item.id}` as any)}
            />
          )}
          ListFooterComponent={
            refreshing ? (
              <View style={styles.refreshLoader}>
                <ActivityIndicator color={theme.colors.primary} />
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

// Property Card in Grid Layout
function PropertyGridCard({ property, onPress }: { property: Property; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.gridCardWrapper}
      activeOpacity={0.9}
    >
      <View style={styles.gridCard}>
        <View style={styles.gridImageContainer}>
          {property.images?.[0] ? (
            <Image
              source={{ uri: property.images[0] }}
              style={styles.gridImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.gridImage, styles.gridImagePlaceholder]}>
              <Text style={styles.gridImagePlaceholderText}>No image</Text>
            </View>
          )}
          {/* Type Badge */}
          {property.type && (
            <View style={styles.gridTypeBadge}>
              <Text style={styles.gridTypeText}>{property.type}</Text>
            </View>
          )}
          {/* Rating Badge */}
          {property.rating > 0 && (
            <View style={styles.gridRatingBadge}>
              <Text style={styles.gridRatingText}>★ {property.rating}</Text>
            </View>
          )}
        </View>
        <View style={styles.gridCardContent}>
          <Text style={styles.gridNeighborhood}>{property.neighborhood}</Text>
          <Text style={styles.gridTitle} numberOfLines={2}>{property.title}</Text>
          <View style={styles.gridMetaRow}>
            <Text style={styles.gridMeta}>{property.beds} bed</Text>
            <Text style={styles.gridMetaDot}>·</Text>
            <Text style={styles.gridMeta}>{property.baths} bath</Text>
          </View>
          <View style={styles.gridPriceRow}>
            <Text style={styles.gridPrice}>
              ₦{property.price?.toLocaleString()}
              <Text style={styles.gridPriceMo}>/MO</Text>
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// Skeleton Loading Card
function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonContent}>
        <View style={[styles.skeletonLine, { width: '40%', marginBottom: 4 }]} />
        <View style={[styles.skeletonLine, { width: '80%', marginBottom: 6, height: 14 }]} />
        <View style={[styles.skeletonLine, { width: '60%', marginBottom: 8, height: 10 }]} />
        <View style={[styles.skeletonLine, { width: '30%', height: 14 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  // Search Header
  searchHeader: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
    paddingVertical: 0,
  },
  filterToggleBtn: {
    marginLeft: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  filterIcon: {
    fontSize: 18,
    color: theme.colors.muted,
  },
  filterIconActive: {
    color: '#fff',
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: theme.colors.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: theme.font.black,
  },
  // Filters Section
  filtersSection: {
    backgroundColor: theme.colors.surface,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chipsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    textTransform: 'capitalize',
  },
  chipTextActive: {
    color: '#fff',
  },
  clearChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.danger,
  },
  clearChipText: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.danger,
  },
  // Results Header
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resultsCount: {
    fontSize: 13,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultsFiltered: {
    fontSize: 11,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
  // Grid
  gridContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  gridRow: {
    gap: 12,
    justifyContent: 'space-between',
  },
  gridCardWrapper: {
    width: CARD_WIDTH,
  },
  gridCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
  },
  gridImageContainer: {
    position: 'relative',
    aspectRatio: 4 / 3,
    backgroundColor: theme.colors.card,
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  gridImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.card,
  },
  gridImagePlaceholderText: {
    fontSize: 12,
    color: theme.colors.muted,
  },
  gridTypeBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  gridTypeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: theme.font.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gridRatingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  gridRatingText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: theme.font.bold,
  },
  gridCardContent: {
    padding: 10,
  },
  gridNeighborhood: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  gridTitle: {
    fontSize: 13,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    lineHeight: 17,
    marginBottom: 4,
    minHeight: 34,
  },
  gridMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  gridMeta: {
    fontSize: 11,
    color: theme.colors.muted,
    fontWeight: theme.font.bold,
  },
  gridMetaDot: {
    fontSize: 11,
    color: theme.colors.muted,
    marginHorizontal: 4,
  },
  gridPriceRow: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 6,
  },
  gridPrice: {
    fontSize: 14,
    fontWeight: theme.font.medium,
    color: theme.colors.primary,
  },
  gridPriceMo: {
    fontSize: 9,
    color: theme.colors.muted,
    fontWeight: theme.font.bold,
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  emptyBtnText: {
    color: '#fff',
    fontWeight: theme.font.bold,
    fontSize: 14,
  },
  // Skeleton
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  skeletonCard: {
    width: CARD_WIDTH,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 4,
  },
  skeletonImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: theme.colors.border,
  },
  skeletonContent: {
    padding: 10,
  },
  skeletonLine: {
    height: 10,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
  },
  refreshLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
