import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { theme } from '@/constants/theme';
import { useAuth } from '@/template';
import type { Chat, ChatMessage, Endereco, Usuario } from '@/types';
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/services/api';

interface ChatListItemProps {
  chat: ChatMessage;
  onPress: () => void;
}

export function ChatListItem({ chat, onPress }: ChatListItemProps) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [otherUser, setOtherUser] = useState<Usuario | null>(null)
  const [endereco, setEndereco] = useState<Endereco | null>(null)

  const handleGet = useCallback( async () => {
    try {
      const dataUser = await AsyncStorage.getItem('@app/aluga-ai')
      if (dataUser) {
        const tempUser = JSON.parse(dataUser)
        setUsuario(tempUser.usuario)
        setOtherUser(chat.locador.id_usuario === tempUser.usuario.id_usuario ? chat.locatario : chat.locador)
      }
      const resp = await api.get(`/api/enderecos/${chat.imovel.id_endereco}`)
      setEndereco(resp.data)
    } catch (error) {
      console.log(error)
    }
  }, [chat.imovel.id_endereco, chat.locador, chat.locatario])

  useEffect(() => {
    handleGet()
  }, [handleGet])

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.content}>
        <Text style={styles.name}>{otherUser?.nome}</Text>
        <Text style={styles.property} numberOfLines={1}>
          {`${endereco?.logradouro}, Nº ${endereco?.numero}`}
        </Text>
        <Text style={styles.price}>R$ {chat.imovel.preco.toFixed(0)}/mês</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: theme.borderRadius.md,
    marginRight: theme.spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    ...theme.typography.h3,
    fontSize: 16,
    color: theme.colors.text,
  },
  property: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  price: {
    ...theme.typography.bodySmall,
    color: theme.colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
});
