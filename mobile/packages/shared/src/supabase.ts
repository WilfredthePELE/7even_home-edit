import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {config} from './config';
let client:SupabaseClient|undefined;
export function getSupabase(){
 if(!config.supabaseUrl || !config.supabaseAnonKey)throw new Error('Supabase OAuth is not configured');
 return client ??= createClient(config.supabaseUrl,config.supabaseAnonKey,{auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
}
export const supabase=new Proxy({} as SupabaseClient,{get(_target,key){const c=getSupabase();const value=c[key as keyof SupabaseClient];return typeof value==='function'?value.bind(c):value;}});
