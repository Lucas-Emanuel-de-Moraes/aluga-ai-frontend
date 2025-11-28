import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAlert } from '@/template';
import { Input, Button } from '@/components';
import { theme } from '@/constants/theme';
import api from '@/services/api';

export default function CreatePropertyScreen() {
  // Dados da propriedade
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('');

  // Endereço
  const [cep, setCep] = useState('');
  const [logradouro, setLogradouro] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('');

  const [loadingCep, setLoadingCep] = useState(false);
  const [loading, setLoading] = useState(false);

  const { showAlert } = useAlert();
  const router = useRouter();

  // Buscar dados do CEP automaticamente
  const fetchCep = async (value: string) => {
    const cleanCep = value.replace(/\D/g, '').slice(0, 8);
    setCep(cleanCep);

    if (cleanCep.length === 8) {
      setLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        console.log(data);

        if (data.erro) {
          showAlert('Erro', 'CEP não encontrado');
        } else {
          setLogradouro(data.logradouro || '');
          setBairro(data.bairro || '');
          setCidade(data.localidade || '');
          setEstado(data.uf || '');
        }
      } catch {
        showAlert('Erro', 'Falha ao consultar CEP');
      } finally {
        setLoadingCep(false);
      }
    }
  };

  // Buscar latitude e longitude via Nominatim
  const fetchCoordinates = async () => {
    const enderecoCompleto = `${logradouro} ${numero}, ${bairro}, ${cidade} - ${estado}, Brasil`;

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      enderecoCompleto
    )}`;

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'app-imoveis/1.0' }
      });

      const data = await response.json();

      if (!data || data.length === 0) return null;

      return {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon)
      };
    } catch (err) {
      console.log(err);
      return null;
    }
  };

  const handleSave = async () => {
    if (!cep || !cidade || !estado || !bairro || !logradouro || !numero || !preco) {
      showAlert('Erro', 'Preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);

    // Buscar coordenadas
    const coords = await fetchCoordinates();

    if (!coords) {
      setLoading(false);
      showAlert('Erro', 'Não foi possível obter latitude e longitude do endereço.');
      return;
    }

    const payload = {
      descricao,
      preco: Number(preco),
      endereco: {
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        estado,
        latitude: coords.latitude,
        longitude: coords.longitude
      }
    };
    
    try {
      const resp = await api.post("/api/enderecos", {
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        estado,
        cep,
        latitude: coords.latitude,
        longitude: coords.longitude
      });
      await api.post("/api/imoveis", {
        descricao,
        preco,
        status: "Disponivel",
        visualizacoes: 0,
        visitas_agendadas: 0,
        visitas_realizadas: 0,
        interesse_count: 0,
        id_endereco: resp.data.id_endereco
      })
      showAlert("Sucesso", "Imóvel cadastrado!");
      router.back();
    } catch (error) {
      console.log(error);
      showAlert("Erro", "Falha ao salvar imóvel");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Cadastrar Imóvel</Text>

      <Input
        placeholder="CEP"
        value={cep}
        onChangeText={fetchCep}
        keyboardType="numeric"
        style={styles.input}
      />

      {loadingCep && (
        <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginBottom: 12 }} />
      )}

      <Input placeholder="Cidade" value={cidade} onChangeText={setCidade} style={styles.input} />
      <Input placeholder="Estado (UF)" value={estado} onChangeText={setEstado} style={styles.input} />
      <Input placeholder="Bairro" value={bairro} onChangeText={setBairro} style={styles.input} />
      <Input placeholder="Rua" value={logradouro} onChangeText={setLogradouro} style={styles.input} />
      <Input placeholder="Número" value={numero} onChangeText={setNumero} style={styles.input} />
      <Input placeholder="Complemento" value={complemento} onChangeText={setComplemento} style={styles.input} />

      <Input
        placeholder="Preço"
        value={preco}
        onChangeText={setPreco}
        keyboardType="numeric"
        style={styles.input}
      />

      <Input
        placeholder="Descrição"
        value={descricao}
        onChangeText={setDescricao}
        style={styles.input}
        multiline
      />

      <View style={styles.actions}>
        <Button title="Cancelar" onPress={() => router.back()} variant="ghost" style={styles.button} />
        <Button
          title={loading ? "Salvando..." : "Salvar"}
          onPress={handleSave}
          disabled={loading}
          variant="secondary"
          style={styles.button}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
  },
  title: {
    ...theme.typography.h2,
    marginBottom: theme.spacing.lg,
  },
  input: {
    marginBottom: theme.spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  button: {
    flex: 1,
  },
});
