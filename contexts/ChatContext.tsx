import { createContext, ReactNode, useState, useEffect } from 'react';
import { useAuth } from '@/template';
import { chatService } from '@/services/chatService';
import type { Chat, Message } from '@/types';

interface ChatContextType {
  chats: Chat[];
  loading: boolean;
  refreshChats: () => Promise<void>;
  getOrCreateChat: (propertyId: string, landlordId: string) => Promise<{ chat: Chat | null; error: string | null }>;
  getMessages: (chatId: string) => Promise<{ messages: Message[] | null; error: string | null }>;
  sendMessage: (chatId: string, content: string, messageType?: 'text' | 'file', fileUrl?: string) => Promise<{ error: string | null }>;
}

export const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshChats = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await chatService.getChats(user.id);
    if (data && !error) setChats(data);
    setLoading(false);
  };

  const getOrCreateChat = async (propertyId: string, landlordId: string) => {
    if (!user) return { chat: null, error: 'User not authenticated' };
    const { data, error } = await chatService.getOrCreateChat(propertyId, user.id, landlordId);
    if (data && !error) await refreshChats();
    return { chat: data, error };
  };

  const getMessages = async (chatId: string) => {
    const { data, error } = await chatService.getMessages(chatId);
    return { messages: data, error };
  };

  const sendMessage = async (chatId: string, content: string, messageType: 'text' | 'file' = 'text', fileUrl?: string) => {
    if (!user) return { error: 'User not authenticated' };
    const { error } = await chatService.sendMessage(chatId, user.id, content, messageType, fileUrl);
    if (!error) await refreshChats();
    return { error };
  };

  useEffect(() => {
    if (user) {
      refreshChats();
    }
  }, [user]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        loading,
        refreshChats,
        getOrCreateChat,
        getMessages,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
