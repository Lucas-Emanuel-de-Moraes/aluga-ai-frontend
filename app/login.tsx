import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlert } from '@/template';
import { Input, Button } from '@/components';
import { theme } from '@/constants/theme';
import api from '@/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [nome, setNome] = useState('');
  const [celular, setCelular] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [userType, setUserType] = useState<'Locatario' | 'Locador'>('Locatario');

  const { showAlert } = useAlert();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert('Erro', 'Preencha todos os campos');
      return;
    }
    try {
      const response = await api.post("/api/usuarios/login", { email, senha: password })
      AsyncStorage.setItem('@app/aluga-ai', JSON.stringify(response.data))
      if(response.data.usuario.tipo_usuario === "Locatario") {
        router.push("/(tenant)")
      } else {
        router.push("/(landlord)")
      }
    } catch (error) {
      console.log(error)
    }
  };

  const handleRegister = async () => {
    if (!email || !password || !celular || !nome) {
      showAlert('Erro', 'Preencha todos os campos');
      return;
    }
    try {
      await api.post("/api/usuarios", {
        nome, email, celular, tipo_usuario: userType, biografia: "", senha: password
      })
      showAlert('Cadastro Confirmado', 'Usuário criado com sucesso');
      setIsRegistering(false)
    } catch (error) {
      console.log(error)
    }
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Image
          source={{ uri: 'https://via.placeholder.com/120x120/5571C7/FFFFFF?text=Aluga+aí' }}
          style={styles.logo}
        />
        <Text style={styles.title}>{isRegistering ? 'Cadastre-se' : 'Aluga aí'}</Text>
        <Text style={styles.subtitle}>
          {isRegistering ? 'Insira seus dados para se registrar' : 'Faça Login na sua conta'}
        </Text>
      </View>

      <Input
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        style={styles.input}
      />
      {isRegistering && (
        <>
          <Input
            placeholder="Nome"
            value={nome}
            onChangeText={setNome}
            keyboardType="default"
            style={styles.input}
          />
          <Input
            placeholder="Celular"
            value={celular}
            onChangeText={(value) => {
              let val = value.replace(/\D/g, '');
              val = val.substring(0, 11);
              val = val
                .replace(/^(\d{2})(\d)/, '($1) $2')
                .replace(/(\d{5})(\d)/, '$1-$2');
              setCelular(val)
            }}
            keyboardType="default"
            style={styles.input}
          />
        </>
      )}
      <Input
        placeholder="Senha"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      {isRegistering && (
        <View style={styles.userTypeContainer}>
          <Text style={styles.userTypeLabel}>Tipo de usuário:</Text>
          <View style={styles.userTypeButtons}>
            <TouchableOpacity
              style={[styles.userTypeButton, userType === 'Locatario' && styles.userTypeButtonActive]}
              onPress={() => setUserType('Locatario')}
            >
              <Text style={[styles.userTypeText, userType === 'Locatario' && styles.userTypeTextActive]}>
                Locatário
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.userTypeButton, userType === 'Locador' && styles.userTypeButtonActive]}
              onPress={() => setUserType('Locador')}
            >
              <Text style={[styles.userTypeText, userType === 'Locador' && styles.userTypeTextActive]}>
                Locador
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Button
        title={isRegistering ? 'Cadastrar' : 'Login'}
        onPress={isRegistering ? handleRegister : handleLogin}
        style={styles.button}
      />
      
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {isRegistering ? 'Já possui uma conta? ' : 'Não possui uma conta? '}
        </Text>
        <TouchableOpacity onPress={() => setIsRegistering(!isRegistering)}>
          <Text style={styles.footerLink}>
            {isRegistering ? 'Faça Login' : 'Cadastre-se'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
  },
  content: {
    padding: theme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.textInverse,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    opacity: 0.9,
  },
  input: {
    marginBottom: theme.spacing.md,
  },
  userTypeContainer: {
    marginBottom: theme.spacing.md,
  },
  userTypeLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textInverse,
    marginBottom: theme.spacing.sm,
  },
  userTypeButtons: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  userTypeButton: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
  },
  userTypeButtonActive: {
    backgroundColor: theme.colors.textInverse,
  },
  userTypeText: {
    ...theme.typography.button,
    color: theme.colors.textInverse,
  },
  userTypeTextActive: {
    color: theme.colors.primary,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: theme.spacing.lg,
  },
  forgotPasswordText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textInverse,
  },
  button: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.textInverse,
    color: theme.colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: theme.spacing.lg,
  },
  footerText: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
  },
  footerLink: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  otpInstructions: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  backText: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    textAlign: 'center',
    marginTop: theme.spacing.md,
    textDecorationLine: 'underline',
  },
});
