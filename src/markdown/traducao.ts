import { defineHastPlugin } from 'satteri';
import { idiomaDoArquivo, type LinguaTraduzida } from '../idiomas/idioma';

type No = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: readonly No[] };

const NOMES: Record<LinguaTraduzida, { notas: string; voltar: string; texto: string }> = {
  en: { notas: 'Notes', voltar: 'Back to text', texto: 'Text' },
  es: { notas: 'Notas', voltar: 'Volver al texto', texto: 'Texto' },
};

/** As notas de rodapé e o bloco de código sem linguagem nascem com nomes em português. Aqui eles mudam nas traduções. */
export const traducao = ({ fileURL }: { fileURL: URL | undefined }) => {
  const idioma = idiomaDoArquivo(fileURL);
  if (idioma === 'pt') return false;
  const nomes = NOMES[idioma];
  return defineHastPlugin({
    name: 'traducao',
    element: {
      filter: ['h2', 'a', 'header'],
      visit(no) {
        const { id, dataFootnoteBackref } = no.properties;
        if (no.tagName === 'h2' && id === 'footnote-label') return { ...no, children: [{ type: 'text', value: nomes.notas }] };
        if (no.tagName === 'a' && dataFootnoteBackref !== undefined) {
          return { ...no, properties: { ...no.properties, ariaLabel: nomes.voltar } };
        }
        const [nome] = no.children as readonly No[];
        if (no.tagName === 'header' && nome?.children?.[0]?.value === 'Texto') {
          return {
            ...no,
            children: [{ type: 'element', tagName: 'span', properties: {}, children: [{ type: 'text', value: nomes.texto }] }],
          };
        }
      },
    },
  });
};
