import { defineHastPlugin } from 'satteri';
import { idiomaDoArquivo, type Idioma } from '../idiomas/idioma';

type No = { type: string; value?: string; children?: readonly No[] };

const textoDe = (no: No): string => no.value ?? (no.children ?? []).map(textoDe).join('');

const PECA: Record<Idioma, { marca: RegExp; rotulo: string }> = {
  pt: { marca: /^princ[ií]pio:$/i, rotulo: 'O princípio por trás' },
  en: { marca: /^principle:$/i, rotulo: 'The principle behind it' },
  es: { marca: /^principio:$/i, rotulo: 'El principio detrás de esto' },
};

/**
 * Troca a citação que começa com "Princípio:" em negrito, ou "Principle:" e "Principio:" nas traduções, pela peça de destaque.
 * As outras citações ficam como estão.
 */
export const principio = ({ fileURL }: { fileURL: URL | undefined }) => {
  const peca = PECA[idiomaDoArquivo(fileURL)];
  return defineHastPlugin({
    name: 'principio',
    element: {
      filter: ['blockquote'],
      visit(citacao) {
        const [primeiro, ...resto] = citacao.children.filter((no) => no.type === 'element');
        if (primeiro?.tagName !== 'p') return;
        const [marca, ...frase] = primeiro.children;
        if (marca?.type !== 'element' || marca.tagName !== 'strong') return;

        // Aceita "**Princípio:** frase" e "**Princípio**: frase".
        const [depois, ...fim] = frase;
        const foraDoNegrito = depois?.type === 'text' && /^\s*:/.test(depois.value);
        const rotulo = textoDe(marca as No).trim() + (foraDoNegrito ? ':' : '');
        if (!peca.marca.test(rotulo)) return;
        const conteudo = foraDoNegrito
          ? [{ ...depois, value: depois.value.replace(/^\s*:\s*/, '') }, ...fim]
          : frase;

        return {
          type: 'element',
          tagName: 'div',
          properties: { className: ['vm-principle'] },
          children: [
            {
              type: 'element',
              tagName: 'p',
              properties: { className: ['rotulo'] },
              children: [{ type: 'text', value: peca.rotulo }],
            },
            { ...primeiro, children: conteudo },
            ...resto,
          ],
        };
      },
    },
  });
};
