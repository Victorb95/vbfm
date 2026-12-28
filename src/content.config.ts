import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { conferirPasta } from './conteudo/arquivos';
import { lerData } from './conteudo/datas';
import { NIVEIS } from './conteudo/niveis';
import type { LinguaTraduzida } from './idiomas/idioma';

const raiz = process.env.CONTEUDO ?? './src/content';

function textosDe(pasta: string): Loader {
  const arquivos = glob({
    base: `${raiz}/${pasta}`,
    pattern: '*.md',
    // O endereço é o nome do arquivo, mesmo que o título mude.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  });
  return {
    ...arquivos,
    async load(contexto) {
      await conferirPasta(raiz, pasta);
      await arquivos.load(contexto);
    },
  };
}

const texto = z.string().trim().min(1);

/** Campo que pode faltar ou ficar em branco. */
const opcional = <T extends z.ZodType>(campo: T) =>
  z.preprocess((valor) => (valor === null || valor === '' ? undefined : valor), campo.optional());

const data = z.unknown().transform((valor, contexto) => {
  try {
    return lerData(valor);
  } catch (erro) {
    contexto.addIssue({ code: 'custom', message: (erro as Error).message });
    return z.NEVER;
  }
});

const artigo = z
  .strictObject({
    tipo: z.literal('artigo'),
    titulo: texto,
    resumo: texto,
    assuntos: z.array(texto).min(1),
    nivel: z.enum(NIVEIS),
    pensadoEm: data,
    revistoEm: opcional(data),
    pergunta: texto,
    substituidoPor: opcional(texto),
  })
  .refine(({ pensadoEm, revistoEm }) => !revistoEm || revistoEm >= pensadoEm, {
    path: ['revistoEm'],
    message: 'revistoEm não pode ser antes de pensadoEm',
  });

/** Registra um momento, por isso não tem revistoEm nem substituidoPor. */
const pensandoAlto = z.strictObject({
  tipo: z.literal('pensando-alto'),
  titulo: texto,
  pensadoEm: data,
  resumo: opcional(texto),
  assuntos: opcional(z.array(texto)).transform((assuntos) => assuntos ?? []),
  pergunta: opcional(texto),
});

const posts = defineCollection({
  loader: textosDe('posts'),
  schema: z.discriminatedUnion('tipo', [artigo, pensandoAlto], {
    error: 'tipo precisa ser artigo ou pensando-alto',
  }),
});

const notas = defineCollection({
  loader: textosDe('notas'),
  schema: z.strictObject({
    titulo: texto,
    pensadoEm: data,
    resumo: opcional(texto),
    assuntos: opcional(z.array(texto)).transform((assuntos) => assuntos ?? []),
  }),
});

const projetos = defineCollection({
  loader: textosDe('projetos'),
  schema: ({ image }) =>
    z
      .strictObject({
        titulo: texto,
        resumo: texto,
        pensadoEm: data,
        pergunta: texto,
        endereco: opcional(z.url()),
        ondeRoda: opcional(texto),
        codigo: opcional(z.url()),
        imagem: opcional(image()),
        imagemDescricao: opcional(texto),
      })
      .refine(({ imagem, imagemDescricao }) => !imagem || imagemDescricao, {
        path: ['imagemDescricao'],
        message: 'imagemDescricao é obrigatória quando há imagem',
      }),
});

// O que não muda com a língua, como nível e datas, vem do texto original. Ver src/conteudo/traducoes.ts.
const daTraducao = { traducaoDe: texto, traduzidoEm: data, titulo: texto };

const traducoesPara = (idioma: LinguaTraduzida) => ({
  // O artigo precisa de todos os campos. Quem confere é juntar(), que conhece o tipo do original.
  posts: defineCollection({
    loader: textosDe(`${idioma}/posts`),
    schema: z.strictObject({
      ...daTraducao,
      resumo: opcional(texto),
      assuntos: opcional(z.array(texto)).transform((assuntos) => assuntos ?? []),
      pergunta: opcional(texto),
    }),
  }),
  notas: defineCollection({
    loader: textosDe(`${idioma}/notas`),
    schema: z.strictObject({
      ...daTraducao,
      resumo: opcional(texto),
      assuntos: opcional(z.array(texto)).transform((assuntos) => assuntos ?? []),
    }),
  }),
  projetos: defineCollection({
    loader: textosDe(`${idioma}/projetos`),
    schema: z.strictObject({
      ...daTraducao,
      resumo: texto,
      pergunta: texto,
      ondeRoda: opcional(texto),
      imagemDescricao: opcional(texto),
    }),
  }),
});

const en = traducoesPara('en');
const es = traducoesPara('es');

export const collections = {
  posts,
  notas,
  projetos,
  postsEn: en.posts,
  notasEn: en.notas,
  projetosEn: en.projetos,
  postsEs: es.posts,
  notasEs: es.notas,
  projetosEs: es.projetos,
};
