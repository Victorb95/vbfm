import type { Pasta } from '../idiomas/rotas';

type Traducao = { traducaoDe: string; traduzidoEm: Date };

export function conferirTraducoes(
  pasta: Pasta,
  originais: string[],
  traducoes: { id: string; traducaoDe: string }[],
): void {
  const feitas = new Map<string, string>();
  for (const { id, traducaoDe } of traducoes) {
    const arquivo = `en/${pasta}/${id}.md`;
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
const TEXTOS = ['resumo', 'ondeRoda', 'imagemDescricao'];
const OBRIGATORIOS = ['ondeRoda', 'imagemDescricao'];

/** Os textos vêm da tradução; nível, datas, imagem e links vêm do original. */
export function juntar<O extends object>(arquivo: string, original: O, traducao: Traducao & Partial<O>): O {
  const { traducaoDe: _, traduzidoEm: __, ...textos } = traducao;
  const semTextos = Object.fromEntries(Object.entries(original).filter(([campo]) => !TEXTOS.includes(campo)));
  for (const campo of OBRIGATORIOS) {
    if (original[campo as keyof O] !== undefined && !textos[campo as keyof typeof textos]) {
      throw new Error(`${arquivo}: falta ${campo}, que existe no texto original`);
    }
  }
  return { ...semTextos, ...textos } as O;
}
