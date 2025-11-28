import { useEffect } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '@/constants/theme';

export default function IndexScreen() {
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!segments) return;
    async function checkUser() {
      const ls = await AsyncStorage.getItem('@app/aluga-ai');
      if (ls) {
        const user = JSON.parse(ls);
        if (user) {
          if (user.usuario.tipo_usuario === 'Locador') {
            router.replace('/(landlord)');
          } else {
            router.replace('/(tenant)');
          }
        } else {
          router.replace('/login');
        }
      } else {
        router.replace('/login');
      }
    }

    checkUser();
  }, [router, segments]);

  return (
    <View style={styles.container}>
      <Image
        source={{ uri: 'https://via.placeholder.com/200x200/5571C7/FFFFFF?text=Aluga+aí' }}
        style={styles.logo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
});
