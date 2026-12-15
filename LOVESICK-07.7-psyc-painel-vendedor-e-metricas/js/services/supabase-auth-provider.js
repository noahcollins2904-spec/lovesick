import { supabase } from '../supabase.js';
export class SupabaseAuthProvider {
  async getSession(){const {data,error}=await supabase.auth.getSession();if(error)throw error;return data.session;}
  async signIn(email,password){const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;return data;}
  async signUp(email,password,metadata={}){const {data,error}=await supabase.auth.signUp({email,password,options:{data:metadata}});if(error)throw error;return data;}
  async signOut(){const {error}=await supabase.auth.signOut();if(error)throw error;}
  onChange(callback){const {data}=supabase.auth.onAuthStateChange((_event,session)=>callback(session));return ()=>data.subscription.unsubscribe();}
}
