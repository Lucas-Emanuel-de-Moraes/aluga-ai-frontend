import { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { chatService } from '@/services/chatService';
import { theme } from '@/constants/theme';
import type { Message, ChatMessage, Usuario, Mensagem, Endereco } from '@/types';
import api from '@/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const [messages, setMessages] = useState<Mensagem[]>([]);
  const [inputText, setInputText] = useState('');
  const [chat, setChat] = useState<ChatMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [endereco, setEndereco] = useState<Endereco | null>(null)

  const flatListRef = useRef<FlatList>(null);

  const loadChat = useCallback(async () => {
    if (typeof id !== 'string') return;
    try {
      const dataUser = await AsyncStorage.getItem('@app/aluga-ai')
      if (dataUser) {
        const tempUser = JSON.parse(dataUser)
        setUsuario(tempUser.usuario)
      }
      const resp = await api.get(`/api/chats/${id}`)
      setChat(resp.data)
      const resp1 = await api.get(`/api/enderecos/${resp.data.imovel.id_endereco}`)
      setEndereco(resp1.data)
    } catch (error) {
      console.log(error)
    }
  }, [id])

  const loadMessages = useCallback(async () => {
    if (typeof id !== 'string') return;
    setLoading(true);
    try {
      const resp = await api.get(`/api/mensagens/chat/${id}`)
      setMessages(resp.data)
    } catch (error) {
      console.log(error)
    }
    setLoading(false);
  }, [id])

  const handleSend = async () => {
    if (!inputText.trim() || typeof id !== 'string') return;
    const text = inputText.trim();
    try {
      await api.post("/api/mensagens", {
        conteudo: text,
        tipo_conteudo: "Texto",
        id_chat: id
      })
    } catch (error) {
      console.log(error)
    }
    setInputText('');
    await loadMessages();
  };

  useEffect(() => {
    loadChat();
    loadMessages();
    const interval = setInterval(loadMessages, 10000);
    return () => clearInterval(interval);
  }, [id, loadChat, loadMessages]);

  const renderMessage = ({ item }: { item: Mensagem }) => {
    const isMine = item.id_remetente === usuario?.id_usuario;

    return (
      <View style={[styles.messageBubble, isMine ? styles.myMessage : styles.theirMessage]}>
        {item.tipo_conteudo === 'file' ? (
          <View style={styles.fileMessage}>
            <Ionicons name="document" size={24} color={isMine ? theme.colors.primary : theme.colors.text} />
            <Text style={[styles.messageText, isMine ? styles.myMessageText : styles.theirMessageText]}>
              Arquivo.pdf
            </Text>
          </View>
        ) : (
          <Text style={[styles.messageText, isMine ? styles.myMessageText : styles.theirMessageText]}>
            {item.conteudo}
          </Text>
        )}
        <Text style={styles.messageTime}>
          {new Date(item.data_envio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={100}
    >
      {chat && (
        <View style={styles.propertyHeader}>
          {/*
          <Image source={{ uri: propertyImage }} style={styles.propertyImage} />
          */}
          <View style={styles.propertyInfo}>
            <Text style={styles.propertyAddress}>
              {endereco?.logradouro}, Nº {endereco?.numero}
            </Text>
            <Text style={styles.propertyNeighborhood}>
              Bairro {endereco?.bairro}
            </Text>
            <Text style={styles.propertyPrice}>R$ {chat.imovel.preco.toFixed(0)}</Text>
          </View>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id_mensagem.toString()}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        refreshing={loading}
        onRefresh={loadMessages}
      />

      <View style={styles.inputContainer}>
        <TouchableOpacity style={styles.iconButton}>
          <Ionicons name="happy-outline" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder="Digite sua mensagem..."
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <TouchableOpacity style={styles.iconButton}>
          <Ionicons name="mic-outline" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconButton}>
          <Ionicons name="camera-outline" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Ionicons name="send" size={20} color={theme.colors.textInverse} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  propertyHeader: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  propertyImage: {
    width: 60,
    height: 40,
    borderRadius: theme.borderRadius.sm,
    marginRight: theme.spacing.sm,
  },
  propertyInfo: {
    flex: 1,
  },
  propertyAddress: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  propertyNeighborhood: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  propertyPrice: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  editButton: {
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
  },
  editButtonText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textInverse,
    fontWeight: '600',
  },
  messagesList: {
    padding: theme.spacing.md,
  },
  messageBubble: {
    maxWidth: '70%',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.sm,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.chatBubbleSent,
  },
  theirMessage: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.chatBubbleReceived,
  },
  messageText: {
    ...theme.typography.body,
  },
  myMessageText: {
    color: theme.colors.text,
  },
  theirMessageText: {
    color: theme.colors.text,
  },
  messageTime: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.xs,
    textAlign: 'right',
  },
  fileMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.xs,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    ...theme.typography.body,
    maxHeight: 100,
  },
  iconButton: {
    padding: theme.spacing.xs,
  },
  sendButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.round,
    padding: theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
