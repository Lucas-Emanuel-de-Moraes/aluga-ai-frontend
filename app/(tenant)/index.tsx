import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PropertyCard } from '@/components';
import { theme } from '@/constants/theme';
import { Favorito, Imovel, Usuario } from '@/types';
import { useEffect, useState } from 'react';
import api from '@/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAlert } from '@/template';

export default function TenantHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [imoveis, setImoveis] = useState<Imovel[]>([])
  const [favorites, setFavorites] = useState<Favorito[]>([])
  const [searchText, setSearchText] = useState("");

  const handlePropertyPress = (propertyId: string) => {
    router.push(`/property/${propertyId}`);
  };

  const { showAlert } = useAlert()

  const handleGet = async () => {
    try {
      const resp = await api.get("/api/imoveis")
      const lista = resp.data;
      const listaCompleta = await Promise.all(
        lista.map(async (imovel: Imovel) => {
          try {
            const [imgResp, endResp] = await Promise.all([
              api.get(`/api/imagens/imovel/${imovel.id_imovel}`),
              api.get(`/api/enderecos/${imovel.id_endereco}`)
            ])
            return {
              ...imovel,
              imagens: imgResp.data,
              endereco: endResp.data
            }
          } catch (error) {
            console.log(error)
            return imovel
          }
        })
      )
      setImoveis(listaCompleta)
      const fav = await api.get("/api/favoritos")
      setFavorites(fav.data)
      const dataUser = await AsyncStorage.getItem('@app/aluga-ai')
      if (dataUser) {
        const tempUser = JSON.parse(dataUser)
        setUsuario(tempUser.usuario)
      }
    } catch (error) {
      console.log(error)
    }
  }

  const handleFavorite = async (isFavorite: boolean, id: number) => {
    if(isFavorite) {
      try {
        const favorites = await api.get("/api/favoritos")
        const favorite = favorites.data.find((i: { id_imovel: number; }) => i.id_imovel === Number(id))
        if(favorite) {
          await api.delete(`/api/favoritos/${favorite.id_favorito}`)
        }
        showAlert("Sucesso", "Imovel Desfavoritado com Sucesso")
      } catch (error) {
        console.log(error)
        showAlert("Erro", "Erro ao realizar ação")
      }
    } else {
      try {
        await api.post("/api/favoritos", { id_imovel: id })
        showAlert("Sucesso", "Imovel Favoritado com Sucesso")
      } catch (error) {
        console.log(error)
        showAlert("Erro", "Erro ao realizar ação")
      }
    }
  }
  useEffect(() => {
    handleGet()
  }, [])

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image
            source={{ uri: 'https://via.placeholder.com/40x40/5571C7/FFFFFF?text=User' }}
            style={styles.avatar}
          />
          <Text style={styles.greeting}>Bem vindo, {usuario?.nome || 'Usuário'}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={24} color={theme.colors.textInverse} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={imoveis.filter(i => 
          i.endereco?.bairro.includes(searchText) ||
          i.endereco?.logradouro.includes(searchText) ||
          i.endereco?.cidade.includes(searchText) ||
          i.endereco?.estado.includes(searchText) ||
          i.endereco?.complemento.includes(searchText)
        )}
        keyExtractor={(item) => item.id_imovel.toString()}
        ListHeaderComponent={
          <>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={theme.colors.textSecondary} />

              <TextInput
                style={styles.searchInput}
                placeholder="Buscar imóvel..."
                placeholderTextColor={theme.colors.textSecondary}
                value={searchText}
                onChangeText={setSearchText}
              />

              <TouchableOpacity>
                <Ionicons name="options-outline" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            {(imoveis).length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="star" size={24} color={theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Casas de Destaque</Text>
                </View>
                <FlatList
                  horizontal
                  data={imoveis.slice(0, 2)}
                  keyExtractor={(item) => item.id_imovel.toString()}
                  renderItem={({ item }) => (
                    <View style={styles.featuredCard}>
                      <PropertyCard
                        property={item}
                        onPress={() => handlePropertyPress(item.id_imovel.toString())}
                        isFavorite={!!favorites.find(f => f.id_imovel === (item.id_imovel))}
                        onFavoritePress={() => handleFavorite(!!favorites.find(f => f.id_imovel === (item.id_imovel)), item.id_imovel)}
                      />
                    </View>
                  )}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.featuredList}
                />
              </>
            )}

            <View style={styles.sectionHeader}>
              <Ionicons name="home" size={24} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Casas disponíveis</Text>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            onPress={() => handlePropertyPress(item.id_imovel.toString())}
            isFavorite={!!favorites.find(f => f.id_imovel === (item.id_imovel))}
            onFavoritePress={() => handleFavorite(!!favorites.find(f => f.id_imovel === (item.id_imovel)), item.id_imovel)}
          />
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchInput: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.primary,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: theme.spacing.sm,
  },
  greeting: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  iconButton: {
    padding: theme.spacing.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  searchPlaceholder: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  featuredList: {
    paddingRight: theme.spacing.md,
  },
  featuredCard: {
    width: 280,
    marginRight: theme.spacing.md,
  },
  listContent: {
    padding: theme.spacing.md,
  },
});
