export type Genero = "feminino" | "masculino" | "unissex";
export type TipoSalto = "alto" | "medio" | "baixo" | "sem_salto";

export type Publico = "feminino" | "masculino" | "ambos";

export interface Categoria {
  id: string;
  nome: string;
  slug: string;
  ordem: number;
  /** Lado da barra de categorias onde aparece (FEMININO, MASCULINO ou os dois). */
  publico?: Publico;
}

export type SecaoHome = "lancamentos" | "promocoes" | "consultoria";

export interface VitrineConfig {
  secoes: { id: SecaoHome; visivel: boolean }[];
  banner_caminho: string | null;
  banner_largura: number | null;
  banner_altura: number | null;
}

export const SECOES_HOME: { id: SecaoHome; rotulo: string }[] = [
  { id: "lancamentos", rotulo: "Lançamentos" },
  { id: "consultoria", rotulo: "Consultoria Elite (chamada da assistente)" },
  { id: "promocoes", rotulo: "Promoções" },
];

export interface Imagem {
  id: string;
  caminho: string;
  ordem: number;
}

export interface Cor {
  id: string;
  nome: string;
  cor_hex: string | null;
  ordem: number;
  tamanhos: string[];
  /** Fotos desta cor (até 5). A primeira cor da lista é a cor principal. */
  imagens: Imagem[];
}

export interface Marca {
  id: string;
  nome: string;
  slug: string;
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
  /** Marca (opcional). Marcas desativadas no painel não aparecem na vitrine. */
  marca: Marca | null;
  lancamento: boolean;
  /** Coluna antiga "destaque": hoje significa "Promoção". */
  destaque: boolean;
  ativo: boolean;
  tipo_salto: TipoSalto | null;
  ocasioes: string[];
  criado_em: string;
  /** Fotos da cor principal (ou todas, se as cores ainda não têm fotos). */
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
  marca?: string;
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
