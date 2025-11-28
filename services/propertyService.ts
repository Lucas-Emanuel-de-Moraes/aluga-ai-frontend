import { getSupabaseClient } from '@/template';
import type { Property } from '@/types';

const supabase = getSupabaseClient();

export const propertyService = {
  async getAll(): Promise<{ data: Property[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .select(`
        *,
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: data as Property[], error: null };
  },

  async getFeatured(): Promise<{ data: Property[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .select(`
        *,
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) return { data: null, error: error.message };
    return { data: data as Property[], error: null };
  },

  async getByLandlord(landlordId: string): Promise<{ data: Property[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('landlord_id', landlordId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: data as Property[], error: null };
  },

  async getById(id: string): Promise<{ data: Property | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .select(`
        *,
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .eq('id', id)
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as Property, error: null };
  },

  async create(property: Partial<Property>): Promise<{ data: Property | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .insert(property)
      .select()
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as Property, error: null };
  },

  async update(id: string, property: Partial<Property>): Promise<{ data: Property | null; error: string | null }> {
    const { data, error } = await supabase
      .from('properties')
      .update({ ...property, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as Property, error: null };
  },

  async delete(id: string): Promise<{ error: string | null }> {
    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', id);

    if (error) return { error: error.message };
    return { error: null };
  },
};
