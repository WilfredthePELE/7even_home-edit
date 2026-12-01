import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import { createMockSupabaseClient } from './mock-supabase.js';
let client:SupabaseClient;
export const supabase=new Proxy({} as SupabaseClient,{get(_target,key){
 if(!client){
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key){
   client=createMockSupabaseClient() as unknown as SupabaseClient;
  } else {
   client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  }
 }
 const value=Reflect.get(client,key);return typeof value==='function'?value.bind(client):value;
}});
