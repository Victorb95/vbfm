import { artigosPublicados } from '../../conteudo/textos';

/** Os artigos publicados, para o servidor da conversa: { "entidade-rica": "Entidade rica: ..." } */
export async function GET() {
  const artigos = await artigosPublicados();
  return Response.json(Object.fromEntries(artigos.map(({ id, data }) => [id, data.titulo])));
}
