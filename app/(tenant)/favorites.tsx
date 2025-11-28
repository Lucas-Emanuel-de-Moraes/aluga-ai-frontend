import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PropertyCard } from '@/components';
import { theme } from '@/constants/theme';
import { Favorito } from '@/types';
import { useEffect, useState } from 'react';
import api from '@/services/api';
import { useAlert } from '@/template';

export default function FavoritesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [favorites, setFavorites] = useState<Favorito[]>([])
  const { showAlert } = useAlert()

  const handleGet = async () => {
    try {
      const resp = await api.get("/api/favoritos")
      const listaFavoritos = resp.data;
      const listaCompletas = await Promise.all(
        listaFavoritos.map(async (item: any) => {
          try {
            const [enderecoResp, imagensResp] = await Promise.all([
              api.get(`/api/enderecos/${item.imovel.id_endereco}`),
              api.get(`/api/imagens/imovel/${item.imovel.id_imovel}`)
            ]);

            return {
              ...item,
              imovel: {
                ...item.imovel,
                endereco: enderecoResp.data,
                imagens: imagensResp.data
              }
            };
          } catch (error) {
            console.log("Erro ao carregar dados do imóvel:", error);
            return item; // retorna sem alterar caso dê erro
          }
        })
      );
      setFavorites(listaCompletas)
    } catch (error) {
      console.log(error)
    }
  }

  const handlePropertyPress = (propertyId: string) => {
    router.push(`/property/${propertyId}`);
  };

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
        <Text style={styles.title}>Minhas Curtidas</Text>
      </View>

      {favorites.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Nenhum imóvel favoritado</Text>
          <Text style={styles.emptySubtext}>Comece a favoritar imóveis que você gosta</Text>
        </View>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => item.id_favorito.toString()}
          renderItem={({ item }) => (
            <PropertyCard
              property={item.imovel}
              onPress={() => handlePropertyPress(item.id_imovel.toString())}
              isFavorite={!!favorites.find(f => f.id_imovel === (item.id_imovel))}
              onFavoritePress={() => handleFavorite(!!favorites.find(f => f.id_imovel === (item.id_imovel)), item.id_imovel)}
            />
          )}
          contentContainerStyle={styles.listContent}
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
  listContent: {
    padding: theme.spacing.md,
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
