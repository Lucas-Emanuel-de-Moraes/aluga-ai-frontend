import { getSupabaseClient } from '@/template';
import type { Chat, Message } from '@/types';

const supabase = getSupabaseClient();

export const chatService = {
  async getChats(userId: string): Promise<{ data: Chat[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('chats')
      .select(`
        *,
        property:properties!inner(*),
        tenant:user_profiles!tenant_id(id, username, email),
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .or(`tenant_id.eq.${userId},landlord_id.eq.${userId}`)
      .order('updated_at', { ascending: false });

    if (error) return { data: null, error: error.message };
    return { data: data as Chat[], error: null };
  },

  async getOrCreateChat(propertyId: string, tenantId: string, landlordId: string): Promise<{ data: Chat | null; error: string | null }> {
    const { data: existing } = await supabase
      .from('chats')
      .select(`
        *,
        property:properties!inner(*),
        tenant:user_profiles!tenant_id(id, username, email),
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .eq('property_id', propertyId)
      .eq('tenant_id', tenantId)
      .single();

    if (existing) return { data: existing as Chat, error: null };

    const { data, error } = await supabase
      .from('chats')
      .insert({ property_id: propertyId, tenant_id: tenantId, landlord_id: landlordId })
      .select(`
        *,
        property:properties!inner(*),
        tenant:user_profiles!tenant_id(id, username, email),
        landlord:user_profiles!landlord_id(id, username, email)
      `)
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as Chat, error: null };
  },

  async getMessages(chatId: string): Promise<{ data: Message[] | null; error: string | null }> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });

    if (error) return { data: null, error: error.message };
    return { data: data as Message[], error: null };
  },

  async sendMessage(chatId: string, senderId: string, content: string, messageType: 'text' | 'file' = 'text', fileUrl?: string): Promise<{ data: Message | null; error: string | null }> {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        chat_id: chatId,
        sender_id: senderId,
        content,
        message_type: messageType,
        file_url: fileUrl || null,
      })
      .select()
      .single();

    if (error) return { data: null, error: error.message };

    await supabase
      .from('chats')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', chatId);

    return { data: data as Message, error: null };
  },
};
