export const theme = {
  colors: {
    bg: '#FDFDFC',
    surface: '#FFFFFF',
    card: '#F7F7F9',
    text: '#0A0A0A',
    muted: '#6B7280',
    border: '#E5E7EB',
    primary: '#D35400',
    primaryDark: '#B84500',
    accent: '#E67E22',
    success: '#2C3E50',
    danger: '#991B1B',
    amber: '#F59E0B',
    emerald: '#10B981',
  },
  spacing: (n: number) => n * 4,
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  font: {
    bold: '700' as const,
    black: '900' as const,
    medium: '500' as const,
  },
  shadow: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  },
};

export const NEIGHBORHOODS = ['Old GRA', 'Trans Amadi', 'Woji', 'Elekahia', 'D-Line', 'New GRA', 'Rumuola', 'Rumudara'];
export const PROPERTY_TYPES = ['Apartment', 'House', 'Villa', 'Duplex', 'Studio'];
