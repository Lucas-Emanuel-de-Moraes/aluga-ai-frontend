import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/constants/theme';
import type { Imovel } from '@/types';

interface PropertyCardProps {
  property: Imovel;
  onPress: () => void;
  onFavoritePress?: () => void;
  isFavorite?: boolean;
  showFavorite?: boolean;
}

export function PropertyCard({ property, onPress, onFavoritePress, isFavorite, showFavorite = true }: PropertyCardProps) {
  const imageUrl = `${process.env.EXPO_PUBLIC_API}${property.imagens?.[0].url.replace("/api", "")}`

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: imageUrl }} style={styles.image} />
        {showFavorite && (
          <TouchableOpacity style={styles.favoriteButton} onPress={onFavoritePress}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={24}
              color={isFavorite ? theme.colors.favorite : theme.colors.textInverse}
            />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.content}>
        <Text style={styles.price}>
          R$ {property.preco.toFixed(0)}/mês
        </Text>
        <Text style={styles.address} numberOfLines={1}>
          {property.endereco?.logradouro}, Nº {property.endereco?.numero}
        </Text>
        <Text style={styles.neighborhood} numberOfLines={1}>
          Bairro {property.endereco?.bairro}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    ...theme.shadows.md,
  },
  imageContainer: {
    position: 'relative',
    height: 180,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  favoriteButton: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: theme.borderRadius.round,
    padding: theme.spacing.sm,
  },
  content: {
    padding: theme.spacing.md,
  },
  price: {
    ...theme.typography.h3,
    color: theme.colors.primary,
  },
  negotiable: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  address: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
  },
  neighborhood: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  features: {
    flexDirection: 'row',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  featureText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});
