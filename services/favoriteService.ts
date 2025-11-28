import { getSupabaseClient } from '@/template';
import type { Favorite, Property } from '@/types';

const supabase = getSupabaseClient();

export const favoriteService = {
  async getAll(userId: string): Promise<{ data: Property[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('favorites')
      .select(`
        property_id,
        properties!inner(
          *,
          landlord:user_profiles!landlord_id(id, username, email)
        )
      `)
      .eq('user_id', userId);

    if (error) return { data: null, error: error.message };
    
    const properties = data?.map((fav: any) => fav.properties) || [];
    return { data: properties as Property[], error: null };
  },

  async toggle(userId: string, propertyId: string): Promise<{ isFavorite: boolean; error: string | null }> {
    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('property_id', propertyId)
      .single();

    if (existing) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('property_id', propertyId);

      if (error) return { isFavorite: false, error: error.message };
      return { isFavorite: false, error: null };
    } else {
      const { error } = await supabase
        .from('favorites')
        .insert({ user_id: userId, property_id: propertyId });

      if (error) return { isFavorite: false, error: error.message };
      return { isFavorite: true, error: null };
    }
  },

  async isFavorite(userId: string, propertyId: string): Promise<{ isFavorite: boolean; error: string | null }> {
    const { data, error } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('property_id', propertyId)
      .single();

    if (error && error.code !== 'PGRST116') return { isFavorite: false, error: error.message };
    return { isFavorite: !!data, error: null };
  },
};
