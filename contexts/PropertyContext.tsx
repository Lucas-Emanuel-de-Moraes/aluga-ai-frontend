import { createContext, ReactNode, useState, useEffect } from 'react';
import { useAuth } from '@/template';
import { propertyService } from '@/services/propertyService';
import { favoriteService } from '@/services/favoriteService';
import type { Property } from '@/types';

interface PropertyContextType {
  properties: Property[];
  featuredProperties: Property[];
  favorites: Property[];
  landlordProperties: Property[];
  loading: boolean;
  refreshProperties: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  refreshLandlordProperties: () => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<void>;
  createProperty: (property: Partial<Property>) => Promise<{ error: string | null }>;
  updateProperty: (id: string, property: Partial<Property>) => Promise<{ error: string | null }>;
  deleteProperty: (id: string) => Promise<{ error: string | null }>;
}

export const PropertyContext = createContext<PropertyContextType | undefined>(undefined);

export function PropertyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [featuredProperties, setFeaturedProperties] = useState<Property[]>([]);
  const [favorites, setFavorites] = useState<Property[]>([]);
  const [landlordProperties, setLandlordProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshProperties = async () => {
    const { data, error } = await propertyService.getAll();
    if (data && !error) setProperties(data);
  };

  const refreshFeaturedProperties = async () => {
    const { data, error } = await propertyService.getFeatured();
    if (data && !error) setFeaturedProperties(data);
  };

  const refreshFavorites = async () => {
    if (!user) return;
    const { data, error } = await favoriteService.getAll(user.id);
    if (data && !error) setFavorites(data);
  };

  const refreshLandlordProperties = async () => {
    if (!user || user.user_type !== 'landlord') return;
    const { data, error } = await propertyService.getByLandlord(user.id);
    if (data && !error) setLandlordProperties(data);
  };

  const toggleFavorite = async (propertyId: string) => {
    if (!user) return;
    const { isFavorite, error } = await favoriteService.toggle(user.id, propertyId);
    if (!error) await refreshFavorites();
  };

  const createProperty = async (property: Partial<Property>) => {
    if (!user) return { error: 'User not authenticated' };
    const { data, error } = await propertyService.create({ ...property, landlord_id: user.id });
    if (!error && data) {
      await refreshLandlordProperties();
      await refreshProperties();
      await refreshFeaturedProperties();
    }
    return { error };
  };

  const updateProperty = async (id: string, property: Partial<Property>) => {
    const { error } = await propertyService.update(id, property);
    if (!error) {
      await refreshLandlordProperties();
      await refreshProperties();
      await refreshFeaturedProperties();
    }
    return { error };
  };

  const deleteProperty = async (id: string) => {
    const { error } = await propertyService.delete(id);
    if (!error) {
      await refreshLandlordProperties();
      await refreshProperties();
      await refreshFeaturedProperties();
    }
    return { error };
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await refreshProperties();
      await refreshFeaturedProperties();
      if (user) {
        if (user.user_type === 'tenant') {
          await refreshFavorites();
        } else if (user.user_type === 'landlord') {
          await refreshLandlordProperties();
        }
      }
      setLoading(false);
    };

    loadData();
  }, [user]);

  return (
    <PropertyContext.Provider
      value={{
        properties,
        featuredProperties,
        favorites,
        landlordProperties,
        loading,
        refreshProperties,
        refreshFavorites,
        refreshLandlordProperties,
        toggleFavorite,
        createProperty,
        updateProperty,
        deleteProperty,
      }}
    >
      {children}
    </PropertyContext.Provider>
  );
}
