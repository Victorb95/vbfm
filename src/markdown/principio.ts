import { defineHastPlugin } from 'satteri';

type No = { type: string; value?: string; children?: readonly No[] };

const textoDe = (no: No): string => no.value ?? (no.children ?? []).map(textoDe).join('');

/**
 * Troca a citação que começa com "Princípio:" em negrito pela peça de destaque.
 * As outras citações ficam como estão.
 */
export const principio = defineHastPlugin({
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
      if (!/^princ[ií]pio:$/i.test(rotulo)) return;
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
            children: [{ type: 'text', value: 'O princípio por trás' }],
          },
          { ...primeiro, children: conteudo },
          ...resto,
        ],
      };
    },
  },
});
