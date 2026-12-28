import { chaveDe } from '../comentarios/alvo';
import { notasPublicadas, postsPublicados, projetosPublicados } from '../conteudo/textos';

/** Os textos publicados, para o servidor dos comentários: { "entidade-rica": "Entidade rica: ...", "projetos.biblioteca": "Biblioteca" } */
export async function GET() {
  const [posts, notas, projetos] = await Promise.all([postsPublicados(), notasPublicadas(), projetosPublicados()]);
  return Response.json(
    Object.fromEntries([
      ...posts.map(({ id, data }) => [chaveDe('posts', id), data.titulo]),
      ...notas.map(({ id, data }) => [chaveDe('notas', id), data.titulo]),
      ...projetos.map(({ id, data }) => [chaveDe('projetos', id), data.titulo]),
    ]),
  );
}
