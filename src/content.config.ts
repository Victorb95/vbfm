import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { conferirPasta } from './conteudo/arquivos';
import { lerData } from './conteudo/datas';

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

const data = z.unknown().transform((valor, contexto) => {
  try {
    return lerData(valor);
  } catch (erro) {
    contexto.addIssue({ code: 'custom', message: (erro as Error).message });
    return z.NEVER;
  }
});

const artigos = defineCollection({
  loader: textosDe('artigos'),
  schema: z
    .strictObject({
      titulo: texto,
      resumo: texto,
      assuntos: z.array(texto).min(1),
      pensadoEm: data,
      revistoEm: data.optional(),
      pergunta: texto,
      substituidoPor: texto.optional(),
    })
    .refine(({ pensadoEm, revistoEm }) => !revistoEm || revistoEm >= pensadoEm, {
      path: ['revistoEm'],
      message: 'revistoEm não pode ser antes de pensadoEm',
    }),
});

const notas = defineCollection({
  loader: textosDe('notas'),
  schema: z.strictObject({
    titulo: texto,
    pensadoEm: data,
    resumo: texto.optional(),
    assuntos: z.array(texto).default([]),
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
        endereco: z.url().optional(),
        ondeRoda: texto.optional(),
        codigo: z.url().optional(),
        imagem: image().optional(),
        imagemDescricao: texto.optional(),
      })
      .refine(({ imagem, imagemDescricao }) => !imagem || imagemDescricao, {
        path: ['imagemDescricao'],
        message: 'imagemDescricao é obrigatória quando há imagem',
      }),
});

export const collections = { artigos, notas, projetos };
