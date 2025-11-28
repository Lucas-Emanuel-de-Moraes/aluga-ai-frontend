import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatListItem } from '@/components';
import { theme } from '@/constants/theme';
import { useEffect, useState } from 'react';
import { ChatMessage } from '@/types';
import api from '@/services/api';

export default function LandlordChatsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [chats, setChats] = useState<ChatMessage[]>([])

  const handleChatPress = (chatId: string) => {
    router.push(`/chat/${chatId}`);
  };

  const handleGet = async () => {
    try {
      const response = await api.get("/api/chats")
      setChats(response.data)
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    handleGet()
  }, [])

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Chats</Text>
      </View>

      {chats.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Nenhuma conversa</Text>
          <Text style={styles.emptySubtext}>Aguarde mensagens de interessados</Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(item) => item.id_chat.toString()}
          renderItem={({ item }) => (
            <ChatListItem chat={item} onPress={() => handleChatPress(item.id_chat.toString())} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.primary,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.textInverse,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  emptyText: {
    ...theme.typography.h3,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  emptySubtext: {
    ...theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
  },
});
