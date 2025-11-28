import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/constants/theme';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Imovel, Usuario } from '@/types';
import api from '@/services/api';

export default function LandlordHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<Usuario>({
    biografia: "",
    celular: "",
    email: "",
    nome: "",
    tipo_usuario: "Locador",
  })
  const [imoveis, setImoveis] = useState<Imovel[]>([])

  const handleAddProperty = () => {
    router.push('/property/create');
  };

  const handlePropertyPress = (propertyId: string) => {
    router.push(`/property/${propertyId}`);
  };

  const handleGet = async (id:string) => {
    try {
      const resp = await api.get("/api/imoveis", { params: { locador_id: id}})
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
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    const checkUser = async () => {
      const ls = await AsyncStorage.getItem("@app/aluga-ai")
      if(ls) {
        const u = JSON.parse(ls)
        if(u) {
          setUser(u.usuario)
          console.log(u)
          handleGet(u.usuario.id_usuario)
        }
      }
    }
    checkUser()
  }, [])

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>Bem vindo, {user?.nome || user?.email?.split('@')[0] || 'Usuário'}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={24} color={theme.colors.textInverse} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.featuredSection}>
          <View style={styles.sectionHeader}>
            <Ionicons name="star" size={24} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Destaque seu local</Text>
          </View>
          <FlatList
            horizontal
            data={imoveis}
            keyExtractor={(item) => item.id_imovel.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.featuredCard}
                onPress={() => handlePropertyPress(item.id_imovel.toString())}
              >
                <Image
                  source={{ uri: (item.imagens?.length || 0) > 0 ? `${process.env.EXPO_PUBLIC_API}${item.imagens?.[0].url.replace("/api", "")}` : 'https://via.placeholder.com/150x100?text=Imóvel' }}
                  style={styles.featuredImage}
                />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyFeatured}>
                <Text style={styles.emptyFeaturedText}>Nenhum imóvel em destaque</Text>
              </View>
            }
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredList}
          />
        </View>

        <View style={styles.propertiesSection}>
          <View style={styles.sectionHeader}>
            <Ionicons name="home" size={24} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Cadastre seu Imóvel</Text>
          </View>

          <FlatList
            data={[{ id_imovel: "add-new", preco: 0, imagens: [], endereco: { logradouro: ""}} , ...imoveis]}
            keyExtractor={(item) => item.id_imovel.toString()}
            numColumns={2}
            renderItem={({ item }) => {
              if (item.id_imovel === 'add-new') {
                return (
                  <TouchableOpacity style={styles.addCard} onPress={handleAddProperty}>
                    <Ionicons name="add-circle" size={48} color={theme.colors.primary} />
                    <Text style={styles.addCardText}>Cadastre seu Imóvel</Text>
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  style={styles.propertyCard}
                  onPress={() => handlePropertyPress(item.id_imovel.toString())}
                >
                  <Image
                    source={{ uri: (item.imagens?.length || 0) > 0 ? `${process.env.EXPO_PUBLIC_API}${item.imagens?.[0].url.replace("/api", "")}` : 'https://via.placeholder.com/150x100?text=Imóvel' }}
                    style={styles.propertyImage}
                  />
                  <View style={styles.propertyInfo}>
                    <Text style={styles.propertyPrice}>R$ {item.preco.toFixed(0)}</Text>
                    <Text style={styles.propertyAddress} numberOfLines={1}>
                      {item.endereco?.logradouro}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
            contentContainerStyle={styles.propertiesList}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  content: {
    flex: 1,
  },
  featuredSection: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  featuredList: {
    gap: theme.spacing.sm,
  },
  featuredCard: {
    marginRight: theme.spacing.sm,
  },
  featuredImage: {
    width: 150,
    height: 100,
    borderRadius: theme.borderRadius.md,
  },
  emptyFeatured: {
    padding: theme.spacing.lg,
  },
  emptyFeaturedText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  propertiesSection: {
    flex: 1,
    padding: theme.spacing.md,
  },
  propertiesList: {
    gap: theme.spacing.md,
  },
  addCard: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  addCardText: {
    ...theme.typography.bodySmall,
    color: theme.colors.primary,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
  },
  propertyCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    marginRight: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  propertyImage: {
    width: '100%',
    aspectRatio: 1,
  },
  propertyInfo: {
    padding: theme.spacing.sm,
  },
  propertyPrice: {
    ...theme.typography.h3,
    fontSize: 14,
    color: theme.colors.primary,
  },
  propertyAddress: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
});
