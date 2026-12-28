import { postsPublicados } from '../../conteudo/textos';

/** Os posts publicados, para o servidor dos comentários: { "entidade-rica": "Entidade rica: ..." } */
export async function GET() {
  const posts = await postsPublicados();
  return Response.json(Object.fromEntries(posts.map(({ id, data }) => [id, data.titulo])));
}
