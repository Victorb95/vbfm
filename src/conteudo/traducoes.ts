import type { LinguaTraduzida } from '../idiomas/idioma';
import type { Pasta } from '../idiomas/rotas';

type Traducao = { traducaoDe: string; traduzidoEm: Date };

export function conferirTraducoes(
  idioma: LinguaTraduzida,
  pasta: Pasta,
  originais: string[],
  traducoes: { id: string; traducaoDe: string }[],
): void {
  const feitas = new Map<string, string>();
  for (const { id, traducaoDe } of traducoes) {
    const arquivo = `${idioma}/${pasta}/${id}.md`;
    if (!originais.includes(traducaoDe)) {
      throw new Error(`${arquivo}: traducaoDe aponta para "${traducaoDe}", que não existe`);
    }
    const outra = feitas.get(traducaoDe);
    if (outra) throw new Error(`${arquivo}: "${traducaoDe}" já foi traduzido em ${outra}`);
    feitas.set(traducaoDe, arquivo);
  }
}

export function estaAtrasada(revistoEm: Date | undefined, traduzidoEm: Date): boolean {
  return revistoEm !== undefined && revistoEm > traduzidoEm;
}

/** Campos escritos em português que podem faltar na tradução. O valor original não pode aparecer no lugar. */
const TEXTOS = ['resumo', 'assuntos', 'pergunta', 'ondeRoda', 'imagemDescricao'];
const OBRIGATORIOS = ['ondeRoda', 'imagemDescricao'];
const DO_ARTIGO = ['resumo', 'assuntos', 'pergunta'];

const falta = (valor: unknown) => !valor || (Array.isArray(valor) && valor.length === 0);

/** Os textos vêm da tradução; nível, datas, imagem e links vêm do original. */
export function juntar<O extends object>(arquivo: string, original: O, traducao: Traducao & Partial<O>): O {
  const { traducaoDe: _, traduzidoEm: __, ...textos } = traducao;
  const semTextos = Object.fromEntries(Object.entries(original).filter(([campo]) => !TEXTOS.includes(campo)));
  const ehArtigo = 'tipo' in original && original.tipo === 'artigo';
  for (const campo of ehArtigo ? DO_ARTIGO : OBRIGATORIOS) {
    if (original[campo as keyof O] !== undefined && falta(textos[campo as keyof typeof textos])) {
      throw new Error(`${arquivo}: falta ${campo}, que existe no texto original`);
    }
  }
  return { ...semTextos, ...textos } as O;
}
