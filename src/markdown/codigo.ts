import type { ShikiTransformer, ThemeRegistration } from 'shiki';

const NOMES: Record<string, string> = {
  bash: 'Terminal',
  'c#': 'C#',
  cs: 'C#',
  csharp: 'C#',
  css: 'CSS',
  hcl: 'Terraform',
  html: 'HTML',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  plaintext: 'Texto',
  py: 'Python',
  python: 'Python',
  sh: 'Terminal',
  sql: 'SQL',
  terraform: 'Terraform',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  yaml: 'YAML',
  yml: 'YAML',
};

export function nomeDaLinguagem(lang: string): string {
  return NOMES[lang.toLowerCase()] ?? lang;
}

/** Aceita também o nome como se escreve: "C#", "CSharp", "TypeScript". */
export const apelidos: Record<string, string> = {
  CSharp: 'csharp',
  Bash: 'bash',
  ...Object.fromEntries(
    Object.entries(NOMES)
      .filter(([lang]) => !['plaintext', 'c#'].includes(lang))
      .map(([lang, nome]) => [nome, lang]),
  ),
};

/** Põe cada bloco dentro de .vm-code, com o nome da linguagem no topo. */
export const moldura: ShikiTransformer = {
  name: 'moldura',
  root(raiz) {
    raiz.children = [
      {
        type: 'element',
        tagName: 'div',
        properties: { class: 'vm-code' },
        children: [
          {
            type: 'element',
            tagName: 'header',
            // Sem isto, a busca junta o nome da linguagem com a primeira palavra do código.
            properties: { 'data-pagefind-ignore': '' },
            children: [
              {
                type: 'element',
                tagName: 'span',
                properties: {},
                children: [{ type: 'text', value: nomeDaLinguagem(this.options.lang) }],
              },
            ],
          },
          ...raiz.children.filter((no) => no.type === 'element'),
        ],
      },
    ];
  },
};

// Cores de código do design system. O Shiki precisa dos valores na hora do build.
const cor = (scope: string[], foreground: string) => ({ scope, settings: { foreground } });

export const tema: ThemeRegistration = {
  name: 'vm',
  type: 'dark',
  colors: { 'editor.background': '#1e2125', 'editor.foreground': '#e9ebed' },
  tokenColors: [
    cor(['keyword', 'storage', 'constant.language', 'variable.language'], '#c4a7e7'),
    cor(['keyword.operator'], '#e9ebed'),
    cor(['keyword.operator.new', 'keyword.operator.expression'], '#c4a7e7'),
    cor(['string'], '#b3cf8a'),
    cor(['entity.name.type', 'entity.other.inherited-class', 'support.type', 'support.class'], '#7fcfc4'),
    cor(['comment', 'punctuation.definition.comment'], '#b4bac1'),
  ],
};
