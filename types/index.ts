export interface Usuario {
  nome: string;
  email: string;
  celular: string;
  tipo_usuario: 'Locador' | 'Locatario';
  biografia: string;
  id_usuario?: number;
  data_cadastro?: string;
}

export interface Imovel {
  descricao: string;
  preco: number;
  status: "Disponivel" | "Indisponivel" | string
  visualizacoes: number;
  visitas_agendadas: number;
  visitas_realizadas: number;
  interesse_count: number;
  id_imovel: number;
  id_locador: number;
  id_endereco: number;
  data_cadastro: string;         // ISO string
  data_ultima_visita: string | null;
  total_favoritos: number;
  media_avaliacoes: number;
  imagens?: ImagemImovel[],
  endereco?: Endereco
}

export interface ImagemImovel {
  filename: string;
  url: string;
  orden: number;
  id_imagem: number;
  id_imovel: number;
}

export interface Endereco {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string; // UF
  cep: string;
  latitude: number;
  longitude: number;
  id_endereco: number;
}

export interface Avaliacao {
  estrelas: number,
  comentario: string,
  tipo_avaliacao: "Locatario_para_Imovel" | "Locatario_para_Locador" | "Locador_para_Locatario",
  id_avaliacao?: number,
  id_avaliador?: number,
  id_avaliado_usuario?: number,
  id_avaliado_imovel?: number,
  data_avaliacao?: string,
}

export interface Favorito {
  id_imovel: number,
  id_favorito: number,
  id_locatario: number,
  data_favoritado?: string,
  imovel: Imovel
}

export interface ChatMessage {
  id_imovel: number,
  id_locatario: number,
  id_chat: number,
  id_locador: number,
  data_inicio: string,
  imovel: Imovel,
  locador: Usuario,
  locatario: Usuario
}

export interface Mensagem {
  conteudo: string;
  tipo_conteudo: string;
  id_mensagem: number;
  id_chat: number;
  id_remetente: number;
  data_envio: string;
  remetente: Usuario;
}





















export type UserType = 'landlord' | 'tenant';

export interface UserProfile {
  id: string;
  username: string | null;
  email: string;
  user_type: UserType;
  phone: string | null;
  created_at: string;
}

export interface Property {
  id: string;
  landlord_id: string;
  title: string;
  description: string | null;
  address_street: string;
  address_number: string;
  address_complement: string | null;
  address_neighborhood: string;
  address_city: string;
  address_state: string;
  address_zipcode: string;
  price: number;
  is_negotiable: boolean;
  is_house: boolean;
  bedrooms: number;
  bathrooms: number;
  garage_spaces: number;
  images: string[];
  latitude: number | null;
  longitude: number | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  landlord?: UserProfile;
  is_favorite?: boolean;
}

export interface Favorite {
  id: string;
  user_id: string;
  property_id: string;
  created_at: string;
}

export interface Chat {
  id: string;
  property_id: string;
  tenant_id: string;
  landlord_id: string;
  created_at: string;
  updated_at: string;
  property?: Property;
  tenant?: UserProfile;
  landlord?: UserProfile;
  last_message?: Message;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  message_type: 'text' | 'file';
  file_url: string | null;
  created_at: string;
}
