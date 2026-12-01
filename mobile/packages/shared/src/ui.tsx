import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  TextInput,
  Image,
  Dimensions,
} from 'react-native';
import { theme } from './theme';

const { width } = Dimensions.get('window');

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
}) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container style={[styles.card, style]} onPress={onPress}>
      {children}
    </Container>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'outline' | 'ghost' | 'emerald';
  loading?: boolean;
  disabled?: boolean;
  style?: any;
  textStyle?: any;
  icon?: React.ReactNode;
}) {
  const bg =
    variant === 'accent'
      ? theme.colors.accent
      : variant === 'outline' || variant === 'ghost'
      ? 'transparent'
      : variant === 'emerald'
      ? theme.colors.emerald
      : theme.colors.primary;
  const border = variant === 'outline' ? theme.colors.border : 'transparent';
  const textColor = variant === 'outline' || variant === 'ghost' ? theme.colors.text : '#fff';

  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: bg, borderColor: border, borderWidth: variant === 'outline' ? 1 : 0 }, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon}
          <Text style={[styles.btnText, { color: textColor }, textStyle]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Loading({ color = theme.colors.primary }: { color?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={color} />
    </View>
  );
}

export function Badge({
  label,
  variant = 'primary',
  style,
}: {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'outline';
  style?: any;
}) {
  const bg =
    variant === 'success'
      ? theme.colors.success
      : variant === 'warning'
      ? theme.colors.amber
      : variant === 'outline'
      ? 'transparent'
      : theme.colors.primary;
  const textColor = variant === 'outline' ? theme.colors.text : '#fff';
  const border = variant === 'outline' ? theme.colors.border : 'transparent';

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border, borderWidth: variant === 'outline' ? 1 : 0 }, style]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export function Input({
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  multiline,
  style,
  icon,
  autoCapitalize,
}: {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: any;
  multiline?: boolean;
  style?: any;
  icon?: React.ReactNode;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  return (
    <View style={[styles.inputContainer, style]}>
      {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
      <TextInput
        style={[styles.input, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.muted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

export function PropertyCard({
  property,
  onPress,
  layout = 'vertical',
}: {
  property: any;
  onPress: () => void;
  layout?: 'vertical' | 'horizontal';
}) {
  if (layout === 'horizontal') {
    return (
      <TouchableOpacity onPress={onPress} style={styles.propertyCardHorizontal}>
        <Image source={{ uri: property.images?.[0] }} style={styles.propertyImageHorizontal} />
        <View style={{ flex: 1, padding: 16, justifyContent: 'space-between' }}>
          <View>
            <Text style={styles.propertyNeighborhood}>{property.neighborhood}</Text>
            <Text style={styles.propertyTitle}>{property.title}</Text>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <Text style={styles.propertyMeta}>{property.beds} Beds</Text>
              <Text style={styles.propertyMeta}>{property.baths} Baths</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <Text style={styles.propertyPriceLabel}>Monthly</Text>
              <Text style={styles.propertyPrice}>₦{property.price?.toLocaleString()}</Text>
            </View>
            <Text style={styles.bookNowText}>Book Now</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} style={styles.propertyCard}>
      <View style={styles.propertyImageContainer}>
        <Image source={{ uri: property.images?.[0] }} style={styles.propertyImage} />
        <View style={styles.propertyTypeBadge}>
          <Text style={styles.propertyTypeText}>{property.type}</Text>
        </View>
      </View>
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.propertyNeighborhood}>{property.neighborhood}</Text>
            <Text style={styles.propertyTitle}>{property.title}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.ratingText}>★ {property.rating}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6' }}>
          <View>
            <Text style={styles.leaseLabel}>Lease</Text>
            <Text style={styles.leasePrice}>₦{property.price?.toLocaleString()}<Text style={styles.perMonth}>/MO</Text></Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.metaNumber}>{property.beds}</Text>
              <Text style={styles.metaLabel}>Beds</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.metaNumber}>{property.baths}</Text>
              <Text style={styles.metaLabel}>Baths</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {actionLabel && onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function AmenityBadge({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.amenityBadge}>
      <Text style={styles.amenityIcon}>{icon}</Text>
      <Text style={styles.amenityLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
  },
  btn: {
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  btnText: {
    fontWeight: theme.font.black,
    fontSize: 14,
    letterSpacing: 0.5,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
  },
  propertyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 16,
    ...theme.shadow.sm,
  },
  propertyCardHorizontal: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 16,
    flexDirection: 'row',
    ...theme.shadow.sm,
  },
  propertyImageContainer: {
    position: 'relative',
    aspectRatio: 4 / 3,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
  },
  propertyImageHorizontal: {
    width: 120,
    height: 120,
  },
  propertyTypeBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  propertyTypeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: theme.font.bold,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  propertyNeighborhood: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    textTransform: 'uppercase',
    letterSpacing: -0.5,
  },
  propertyMeta: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  propertyPriceLabel: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  propertyPrice: {
    fontSize: 20,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  bookNowText: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
    textTransform: 'uppercase',
    letterSpacing: 1,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.text,
    paddingBottom: 2,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.text,
  },
  leaseLabel: {
    fontSize: 12,
    fontWeight: theme.font.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  leasePrice: {
    fontSize: 18,
    fontWeight: theme.font.medium,
    color: theme.colors.primary,
  },
  perMonth: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
  },
  metaNumber: {
    fontSize: 14,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: theme.font.bold,
    color: theme.colors.muted,
    textTransform: 'uppercase',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  sectionSubtitle: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  sectionAction: {
    fontSize: 10,
    fontWeight: theme.font.bold,
    color: theme.colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.primary,
    paddingBottom: 2,
  },
  amenityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  amenityIcon: {
    fontSize: 16,
  },
  amenityLabel: {
    fontSize: 12,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
});
