import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Platform, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAlert } from '@/template';
import { theme } from '@/constants/theme';
import type { Avaliacao, Imovel, Usuario } from '@/types';
import api from '@/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button } from '@/components';
import * as ImagePicker from "expo-image-picker";

// Tipos locais para evitar import de react-native-maps (que quebra no Web)
type MapViewType = any;
type MarkerType = any;

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams();
  const [property, setProperty] = useState<Imovel | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [proprietario, setProprietario] = useState<Usuario | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([])
  const [avaliacoesImovel, setAvaliacoesImovel] = useState<Avaliacao[]>([])
  const [indexImage, setIndexImage] = useState<number>(0)
  const [novaNota, setNovaNota] = useState<number>(0);
  const [novaMensagem, setNovaMensagem] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selected, setSelected] = useState<"avaliador" | "imovel">("imovel");

  function handleSelect(type: "avaliador" | "imovel") {
    setSelected(type);
  } 

  const router = useRouter()
  const { showAlert } = useAlert();

  async function assetToBlob(asset: ImagePicker.ImagePickerAsset): Promise<Blob> {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    return blob;
  }

  const handleGet = useCallback(async () => {
    try {
      const response = await api.get(`/api/imoveis/${id}`);
      const imagens = (await api.get(`/api/imagens/imovel/${id}`)).data;
      const endereco = (await api.get(`/api/enderecos/${response.data.id_endereco}`)).data;
      const proprietario = (await api.get(`/api/usuarios/${response.data.id_locador}`)).data;
      const avaliacoes = (await api.get(`/api/avaliacoes`, { params: { usuario_id: proprietario.id_usuario}})).data
      const avaliacoesI = (await api.get(`/api/avaliacoes`, { params: { imovel_id: id}})).data
      const favorit = await api.get("/api/favoritos")
      if(favorit.data.find((i: { id_imovel: number; }) => i.id_imovel === Number(id))) {
        setIsFavorite(true)
      }
      setAvaliacoes(avaliacoes)
      setAvaliacoesImovel(avaliacoesI)
      setProperty({ ...response.data, imagens, endereco });
      setProprietario(proprietario);
    } catch (error) {
      console.log(error);
    }

    const dataUser = await AsyncStorage.getItem('@app/aluga-ai');
    if (dataUser) {
      const tempUser = JSON.parse(dataUser);
      console.log(tempUser)
      setUsuario(tempUser.usuario);
    }
  }, [id]);


  const handleImageSubmit = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        alert("Permissão de acesso às imagens necessária.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        aspect: [4, 4],
        quality: 1,
        allowsMultipleSelection: false
      });
      if (result.canceled) return;
      const image = result.assets[0];
      const blob = await assetToBlob(image)
      const formData = new FormData();
      if(blob) {
        formData.append("file", blob);

        // 4. Faz requisição
        const response = await api.post(`/uploads/imagens-imovel`, formData);
        await api.post("/api/imagens", {
          filename: response.data.filename,
          url: response.data.url,
          orden: Math.max(...property?.imagens?.map(item => item.orden) || [1]),
          id_imovel: id
        })
        showAlert("Sucesso", "Imagem enviada por sucesso.");
        handleGet()
      }
    } catch (error) {
      console.error("Erro ao enviar imagem:", error);
    }
  };

  const handleDeleteImage = async () => {
    if (!property?.imagens || property.imagens.length === 0) return;
    const imagem = property.imagens[indexImage];
    try {
      await api.delete(`/api/imagens/${imagem.id_imagem}`);
      handleGet()
      setIndexImage(0)
      showAlert("Excluido", "Imagem removida com sucesso!");
    } catch (error) {
      console.log(error);
      showAlert("Erro", "Erro ao excluir imagem");
    }
  };

  const handleFavorite = async () => {
    if(isFavorite) {
      try {
        const favorites = await api.get("/api/favoritos")
        const favorite = favorites.data.find((i: { id_imovel: number; }) => i.id_imovel === Number(id))
        if(favorite) {
          await api.delete(`/api/favoritos/${favorite.id_favorito}`)
          setIsFavorite(false)
        }
        showAlert("Sucesso", "Imovel Desfavoritado com Sucesso")
      } catch (error) {
        console.log(error)
        showAlert("Erro", "Erro ao realizar ação")
      }
    } else {
      try {
        await api.post("/api/favoritos", { id_imovel: id })
        setIsFavorite(true)
        showAlert("Sucesso", "Imovel Favoritado com Sucesso")
      } catch (error) {
        console.log(error)
        showAlert("Erro", "Erro ao realizar ação")
      }
    }
  }

  const handleSubmitAvaliacao = async () => {
    if (novaNota <= 0) {
      showAlert("Erro", "Selecione uma nota entre 1 e 5 estrelas.");
      return;
    }

    if (!novaMensagem.trim()) {
      showAlert("Erro", "Digite uma mensagem para sua avaliação.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload =
        selected === "avaliador"
          ? {
              comentario: novaMensagem,
              estrelas: novaNota,
              tipo_avaliacao: "Locatario_para_Locador",
              id_avaliado_usuario: proprietario?.id_usuario,
            }
          : {
              comentario: novaMensagem,
              estrelas: novaNota,
              tipo_avaliacao: "Locatario_para_Imovel",
              id_avaliado_imovel: id,
            };
      await api.post("/api/avaliacoes", payload);

      showAlert("Sucesso", "Avaliação enviada!");

      setNovaMensagem("");
      setNovaNota(0);

      handleGet();
    } catch (error) {
      console.log(error);
      showAlert("Erro", "Não foi possível enviar sua avaliação.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleChat = async () => {
    try {
      const get = await api.get("/api/chats")
      const chats = get.data
      if(!chats.find((i: { id_imovel: string }) => i.id_imovel !== id)) {
        const resp = await api.post("/api/chats", {
          id_imovel: id,
          id_locatario: usuario?.id_usuario
        })
        router.push(`/chat/${resp.data.id_chat}`)
      }
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    handleGet();
  }, [handleGet]);

  if (!usuario || !property) return <Text>Carregando...</Text>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.imageContainer}>
        {property.imagens && property.imagens.length > 0 ? (
          <>
            <Image
              source={{ uri: `${process.env.EXPO_PUBLIC_API}${property.imagens?.[indexImage].url.replace("/api", "")}` }}
              style={styles.image}
            />

            {/* Botão: imagem anterior */}
            <TouchableOpacity
              style={styles.arrowLeft}
              onPress={() => {
                setIndexImage((prev) =>
                  prev > 0 ? prev - 1 : (property.imagens?.length || 0) - 1 // loop opcional
                );
              }}
            >
              <Ionicons name="chevron-back" size={32} color="#fff" />
            </TouchableOpacity>

            {/* Botão: avançar imagem */}
            <TouchableOpacity
              style={styles.arrowRight}
              onPress={() => {
                setIndexImage((prev) =>
                  prev < (property.imagens?.length || 0) - 1 ? prev + 1 : 0 // loop opcional
                );
              }}
            >
              <Ionicons name="chevron-forward" size={32} color="#fff" />
            </TouchableOpacity>
            
            {usuario.tipo_usuario === "Locador" && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDeleteImage}
              >
                <Ionicons name="close" size={26} color="#fff" />
              </TouchableOpacity>
            )}
          </>
        ) : (
          <View style={styles.noImage}>
            <Text style={{ color: "#fff" }}>Sem imagens</Text>
          </View>
        )}

        {usuario.tipo_usuario === 'Locatario' && (
          <TouchableOpacity style={styles.favoriteButton} onPress={handleFavorite}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={32}
              color={isFavorite ? theme.colors.favorite : theme.colors.textInverse}
            />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.content}>
        {usuario.tipo_usuario === "Locador" && (
          <Button
            title={"Adicionar Imagens"}
            onPress={handleImageSubmit}
            style={styles.button}
            variant='secondary'
          />
        )}
        <View style={styles.header}>
          <View>
            <Text style={styles.price}>Aluguel R$ {Number(property.preco).toFixed(0)}</Text>
            <View style={styles.rating}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons key={star} name="star" size={24} color={
                  (avaliacoesImovel.reduce((acc, item) => acc + item.estrelas, 0) / avaliacoesImovel.length) || 0 > star ?
                    theme.colors.rating : theme.colors.textInverse
                } />
              ))}
            </View>
          </View>
          <View>
            {usuario.tipo_usuario === 'Locatario' && (
              <TouchableOpacity style={styles.chatButton} onPress={handleChat}>
                <Text style={styles.chatButtonText}>Chat</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={styles.address}>
          {property.endereco?.logradouro}, Nº {property.endereco?.numero}
        </Text>
        <Text style={styles.neighborhood}>Bairro {property.endereco?.bairro}</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descrição</Text>
          <View style={styles.descriptionBox}>
            <Text style={styles.description}>{property.descricao}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre o proprietário</Text>
          <View style={styles.ownerBox}>
            <View style={styles.ownerInfo}>
              <Text style={styles.ownerName}>{proprietario?.nome}</Text>
              <View style={styles.rating}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons key={star} name="star" size={16} color={
                    (avaliacoes.reduce((acc, item) => acc + item.estrelas, 0) / avaliacoes.length) || 0 > star ?
                    theme.colors.rating : theme.colors.textInverse
                  } />
                ))}
              </View>
              <Text style={styles.ownerDescription}>{proprietario?.biografia}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Avaliações</Text>
          <View style={styles.ownerBox}>
            {avaliacoesImovel.map(avaliacao => (
              <View style={styles.ownerInfo} key={avaliacao.id_avaliacao}>
                <View style={styles.rating}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons key={star} name="star" size={16} color={
                      avaliacao.estrelas || 0 > star ?
                      theme.colors.rating : theme.colors.textInverse
                    } />
                  ))}
                </View>
                <Text style={styles.ownerDescription}>{avaliacao.comentario}</Text>
              </View>
            ))}
            {avaliacoesImovel.length <= 0 && (
              <Text style={styles.ownerDescription}>Nenhuma avaliação submetida</Text>
            )}
          </View>
        </View>

        {usuario.tipo_usuario === "Locatario" && (
          <View style={styles.reviewBox}>
            <View>
              <Text style={styles.title}>Tipo de Avaliação</Text>

              <TouchableOpacity
                style={styles.option}
                onPress={() => handleSelect("imovel")}
              >
                <View style={[styles.radio, selected === "imovel" && styles.radioSelected]} />
                <Text style={styles.label}>Avaliar Imóvel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.option}
                onPress={() => handleSelect("avaliador")}
              >
                <View style={[styles.radio, selected === "avaliador" && styles.radioSelected]} />
                <Text style={styles.label}>Avaliar Avaliador</Text>
              </TouchableOpacity>
            </View>

            {/* Seleção de estrelas */}
            <View style={styles.ratingSelector}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setNovaNota(star)}>
                  <Ionicons
                    name="star"
                    size={28}
                    color={novaNota >= star ? theme.colors.rating : "#ccc"}
                    style={{ marginRight: 6 }}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Campo de mensagem */}
            <View style={styles.textArea}>
              <Text style={styles.label}>Mensagem</Text>
              <TextInput
                style={styles.input}
                multiline
                placeholder="Escreva sua avaliação..."
                value={novaMensagem}
                onChangeText={setNovaMensagem}
              />
            </View>

            {/* Botão enviar */}
            <Button
              title={isSubmitting ? "Enviando..." : "Enviar avaliação"}
              onPress={handleSubmitAvaliacao}
              disabled={isSubmitting}
              style={{ marginTop: 10 }}
              variant='secondary'
            />
          </View>
        )}

        {/*
        {property.endereco && (
          <SafeMap
            latitude={property.endereco.latitude}
            longitude={property.endereco.longitude}
          />
        )}
        */}

      </View>
    </ScrollView>
  );
}

/* ----------------------------------------------- */
/*                COMPONENTE DO MAPA               */
/* ----------------------------------------------- */
/*
function SafeMap({latitude,longitude}: {latitude: number;longitude: number}) {
  if (Platform.OS === 'web') {
    return (
      <View style={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Mapa indisponível na web</Text>
      </View>
    );
  }

  // Require só no mobile
  const Maps = require('react-native-maps') as {
    default: MapViewType;
    Marker: MarkerType;
  };

  const MapView = Maps.default;
  const Marker = Maps.Marker;

  return (
    <View style={{ height: 250, borderRadius: 16, overflow: 'hidden', marginBottom: 20 }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
      >
        <Marker coordinate={{ latitude, longitude }} />
      </MapView>
    </View>
  );
}
*/
/* ----------------------------------------------- */
/*                     STYLES                      */
/* ----------------------------------------------- */

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: theme.colors.textInverse,
    marginBottom: 6,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#555",
    marginRight: 10,
  },
  radioSelected: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  reviewBox: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
  },
  ratingSelector: {
    flexDirection: "row",
    marginBottom: theme.spacing.md,
  },
  textArea: {
    marginBottom: theme.spacing.md,
  },
  label: {
    color: theme.colors.textInverse,
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    textAlignVertical: "top",
    fontSize: 14,
  },
  deleteButton: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 6,
    borderRadius: 20,
    zIndex: 2,
  },
  button: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.primary,
  },
  arrowLeft: {
    position: 'absolute',
    top: '50%',
    left: 10,
    transform: [{ translateY: -16 }],
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 8,
    borderRadius: 30,
  },

  arrowRight: {
    position: 'absolute',
    top: '50%',
    right: 10,
    transform: [{ translateY: -16 }],
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 8,
    borderRadius: 30,
  },

  noImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#444',
    justifyContent: 'center',
    alignItems: 'center'
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  imageContainer: {
    position: 'relative',
    height: 300,
  },

  image: {
    width: '100%',
    height: '100%',
  },

  favoriteButton: {
    position: 'absolute',
    top: theme.spacing.md,
    right: theme.spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: theme.borderRadius.round,
    padding: theme.spacing.sm,
  },

  content: {
    padding: theme.spacing.md,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },

  price: {
    ...theme.typography.h2,
    color: theme.colors.primary,
  },

  chatButton: {
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },

  chatButtonText: {
    ...theme.typography.button,
    color: theme.colors.textInverse,
  },

  address: {
    ...theme.typography.h3,
    marginBottom: theme.spacing.xs,
  },

  neighborhood: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },

  section: {
    marginBottom: theme.spacing.lg,
  },

  sectionTitle: {
    ...theme.typography.h3,
    marginBottom: theme.spacing.md,
  },

  descriptionBox: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
  },

  description: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
  },

  ownerBox: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
  },

  ownerInfo: {
    flex: 1,
  },

  ownerName: {
    ...theme.typography.h3,
    fontSize: 18,
    color: theme.colors.textInverse,
  },

  ownerDescription: {
    ...theme.typography.bodySmall,
    color: theme.colors.textInverse,
    lineHeight: 20,
  },

  rating: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
});
