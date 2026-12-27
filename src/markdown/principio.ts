import { defineHastPlugin } from 'satteri';

type No = { type: string; value?: string; children?: readonly No[] };

const textoDe = (no: No): string => no.value ?? (no.children ?? []).map(textoDe).join('');

/**
 * Troca a citação que começa com "**Princípio:**" pela peça de destaque.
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
      if (!/^princ[ií]pio:$/i.test(textoDe(marca as No).trim())) return;

      return {
        type: 'element',
        tagName: 'aside',
        properties: { className: ['vm-principle'], ariaLabel: 'Princípio' },
        children: [
          {
            type: 'element',
            tagName: 'p',
            properties: { className: ['rotulo'] },
            children: [{ type: 'text', value: 'O princípio por trás' }],
          },
          { ...primeiro, children: frase },
          ...resto,
        ],
      };
    },
  },
});
