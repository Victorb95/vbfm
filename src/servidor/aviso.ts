import { enderecoDaChave } from '../comentarios/alvo';
import type { Ambiente } from './rotas';

type Novidade = { tipo: 'comentario' | 'denuncia'; artigo: string; titulo: string; comentarioId: string; origem: string };

const ASSUNTO = { comentario: 'Comentário novo', denuncia: 'Denúncia' };

/** Avisa o dono sem levar o texto nem o nome, para que apagar a conta não deixe cópia na caixa de entrada. Nunca falha. */
export async function avisar({ EMAIL, EMAIL_AVISO }: Ambiente, novidade: Novidade): Promise<void> {
  if (!EMAIL || !EMAIL_AVISO) return;
  const { tipo, artigo, titulo, comentarioId, origem } = novidade;
  try {
    await EMAIL.send({
      from: { email: 'avisos@vbfm.dev', name: 'vbfm.dev' },
      to: EMAIL_AVISO,
      subject: `${ASSUNTO[tipo]} em “${titulo}”`,
      text: `${ASSUNTO[tipo]} em “${titulo}”.\n\n${origem}${enderecoDaChave(artigo)}#c-${comentarioId}\n`,
    });
  } catch (motivo) {
    // A mensagem do erro pode trazer o endereço, então só o código vai para o registro.
    console.error('Falha ao avisar por e-mail', (motivo as { code?: string }).code ?? 'sem código');
  }
}
