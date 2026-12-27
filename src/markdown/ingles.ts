import { defineHastPlugin } from 'satteri';
import { idiomaDoArquivo } from '../idiomas/idioma';

type No = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: readonly No[] };

/** As notas de rodapé e o bloco de código sem linguagem nascem com nomes em português. Aqui eles mudam nos textos em inglês. */
export const ingles = ({ fileURL }: { fileURL: URL | undefined }) =>
  idiomaDoArquivo(fileURL) === 'en' &&
  defineHastPlugin({
    name: 'ingles',
    element: {
      filter: ['h2', 'a', 'header'],
      visit(no) {
        const { id, dataFootnoteBackref } = no.properties;
        if (no.tagName === 'h2' && id === 'footnote-label') return { ...no, children: [{ type: 'text', value: 'Notes' }] };
        if (no.tagName === 'a' && dataFootnoteBackref !== undefined) {
          return { ...no, properties: { ...no.properties, ariaLabel: 'Back to text' } };
        }
        const [nome] = no.children as readonly No[];
        if (no.tagName === 'header' && nome?.children?.[0]?.value === 'Texto') {
          return {
            ...no,
            children: [{ type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: 'Text' }] }],
          };
        }
      },
    },
  });
