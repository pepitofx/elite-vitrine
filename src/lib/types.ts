export type Genero = "feminino" | "masculino" | "unissex";
export type TipoSalto = "alto" | "medio" | "baixo" | "sem_salto";

export interface Categoria {
  id: string;
  nome: string;
  slug: string;
  ordem: number;
}

export interface Imagem {
  id: string;
  caminho: string;
  ordem: number;
}

export interface Cor {
  id: string;
  nome: string;
  cor_hex: string | null;
  imagem_id: string | null;
  ordem: number;
  tamanhos: string[];
}

export interface Produto {
  id: string;
  nome: string;
  slug: string;
  descricao: string | null;
  preco_centavos: number;
  preco_antigo_centavos: number | null;
  genero: Genero;
  categoria: Categoria | null;
  lancamento: boolean;
  destaque: boolean;
  ativo: boolean;
  tipo_salto: TipoSalto | null;
  ocasioes: string[];
  criado_em: string;
  imagens: Imagem[];
  cores: Cor[];
}

export interface Unidade {
  id: string;
  nome: string;
  whatsapp: string | null;
  telefone: string | null;
  endereco: string | null;
  link_mapa: string | null;
}

export interface Filtros {
  q?: string;
  genero?: string;
  categoria?: string;
  cor?: string;
  tamanho?: string;
}

export const GENEROS: { valor: Genero; rotulo: string }[] = [
  { valor: "feminino", rotulo: "Feminino" },
  { valor: "masculino", rotulo: "Masculino" },
  { valor: "unissex", rotulo: "Unissex" },
];

export const TAMANHOS = [
  "Único",
  ...Array.from({ length: 13 }, (_, i) => String(33 + i)),
];
