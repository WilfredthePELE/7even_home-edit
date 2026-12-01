import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, theme, Badge } from '@7even/shared';

const AVATAR_PLACEHOLDER = 'https://ui-avatars.com/api/?name=U&background=D35400&color=fff&size=128';

function MenuRow({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.menuLeft}>
        <Text style={styles.menuIcon}>{icon}</Text>
        <Text style={[styles.menuLabel, danger && { color: theme.colors.danger }]}>{label}</Text>
      </View>
      <Text style={styles.menuChevron}>›</Text>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const displayName = user?.fullName || user?.email?.split('@')[0] || 'Guest';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.heading}>Profile</Text>
          <Text style={styles.subheading}>Manage your account</Text>
        </View>

        {/* Avatar Card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarWrap}>
            {user?.avatar ? (
              <Image
                source={{ uri: user.avatar }}
                style={styles.avatar}
                defaultSource={{ uri: `https://ui-avatars.com/api/?name=${initials}&background=D35400&color=fff&size=128` }}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{displayName}</Text>
            <Text style={styles.userEmail}>{user?.email || '—'}</Text>
            {user?.phone ? <Text style={styles.userPhone}>{user.phone}</Text> : null}
            <View style={styles.badgeRow}>
              <Badge label="Verified Guest" variant="success" />
            </View>
          </View>
        </View>

        {/* Menu */}
        <View style={styles.menuCard}>
          <MenuRow icon="📋" label="My Bookings" onPress={() => router.push('/(tabs)/bookings' as any)} />
          <View style={styles.menuDivider} />
          <MenuRow icon="💬" label="Support" onPress={() => router.push('/support' as any)} />
          <View style={styles.menuDivider} />
          <MenuRow icon="⚙️" label="Settings" onPress={() => {}} />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut} activeOpacity={0.7}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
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
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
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
  avatarCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    ...theme.shadow.sm,
  },
  avatarWrap: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarPlaceholder: {
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#fff',
    fontSize: 22,
    fontWeight: theme.font.black,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontSize: 18,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  userEmail: {
    fontSize: 13,
    color: theme.colors.muted,
  },
  userPhone: {
    fontSize: 13,
    color: theme.colors.muted,
  },
  badgeRow: {
    marginTop: 8,
  },
  menuCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: 16,
    ...theme.shadow.sm,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIcon: {
    fontSize: 20,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: theme.font.medium,
    color: theme.colors.text,
  },
  menuChevron: {
    fontSize: 22,
    color: theme.colors.muted,
    fontWeight: theme.font.medium,
  },
  menuDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginHorizontal: 20,
  },
  logoutBtn: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 1,
    borderColor: theme.colors.danger,
  },
  logoutText: {
    color: theme.colors.danger,
    fontWeight: theme.font.bold,
    fontSize: 14,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
