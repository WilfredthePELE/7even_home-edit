/**
 * Runtime config for the 7even mobile apps.
 *
 * VITE_API_URL is injected at build time via Expo's extra / app.json.
 * It MUST point at the deployed web backend (the same Express API that
 * powers 7even-homes-beta.vercel.app). The apps are thin native shells
 * over that backend — no server logic is duplicated.
 */
import Constants from 'expo-constants';

interface AppConfig {
  apiUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  appScheme: string;
  appRole: 'user' | 'host';
}

// Fallbacks so type-checking works without a built native binary.
const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AppConfig>;

export const config: AppConfig = {
  apiUrl: extra.apiUrl ?? 'https://7even-homes-beta.vercel.app',
  supabaseUrl: extra.supabaseUrl ?? '',
  supabaseAnonKey: extra.supabaseAnonKey ?? '',
  appScheme: extra.appScheme ?? '7evenhomes',
  appRole: extra.appRole ?? 'user',
};

export const API_BASE = config.apiUrl;
