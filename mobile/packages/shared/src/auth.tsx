import React,{createContext,useContext,useEffect,useState} from 'react';
import {api} from './api';
import type {User} from './types';
interface AuthContextType {user:User|null;loading:boolean;signIn:(email:string,password:string)=>Promise<void>;signUp:(email:string,password:string,fullName:string)=>Promise<void>;signOut:()=>Promise<void>}
const AuthContext=createContext<AuthContextType>({user:null,loading:true,signIn:async()=>{},signUp:async()=>{},signOut:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;api.getCurrentUser().then(u=>{if(active)setUser(u);}).catch(()=>{if(active)setUser(null);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 const signIn=async(email:string,password:string)=>{await api.signIn(email,password);setUser(await api.getCurrentUser());};
 const signUp=async(email:string,password:string,fullName:string)=>{await api.signUp(email,password,fullName);setUser(await api.getCurrentUser());};
 const signOut=async()=>{await api.signOut();setUser(null);};
 return <AuthContext.Provider value={{user,loading,signIn,signUp,signOut}}>{children}</AuthContext.Provider>;
}
export function useAuth(){return useContext(AuthContext);}
export async function signInWithGoogle(_scheme:string){throw new Error('Use email sign-in in the native app.');}
