import { supabase } from '../supabase.js';
/** Adaptador remoto. Mantém operações de persistência fora das telas. */
export class SupabaseCreatorRepository {
  async health(){const {error}=await supabase.from('digital_products').select('id',{head:true,count:'exact'});if(error)throw error;return true;}
  async listProducts(){const {data,error}=await supabase.from('digital_products').select('*, digital_offers(*)').order('created_at',{ascending:false});if(error)throw error;return data||[];}
  async createProduct(input){const {data:userData,error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!userData.user)throw new Error('Faça login antes de enviar produtos.');const {data,error}=await supabase.from('digital_products').insert({owner_id:userData.user.id,name:input.name,slug:input.slug,category:input.category||'Outros',description:input.description,product_type:input.product_type,status:input.status||'draft'}).select().single();if(error)throw error;return data;}
  async listOrders(){const {data,error}=await supabase.from('digital_orders').select('*, digital_order_items(*)').order('created_at',{ascending:false});if(error)throw error;return data||[];}
  async listMemberships(){const {data,error}=await supabase.from('digital_memberships').select('*, digital_products(name)').order('created_at',{ascending:false});if(error)throw error;return data||[];}
}
