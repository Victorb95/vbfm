import { describe, expect, test } from 'vitest';
import { passouDoLimite, pode, validarTexto, voltaSegura } from '../../src/comentarios/regras';
import type { Acao, Papel } from '../../src/comentarios/tipos';

const deOutro = { meu: false, doDono: false };
const meu = { meu: true, doDono: false };

describe('quem pode o quê', () => {
  const tabela: Record<Acao, Papel[]> = {
    comentar: ['leitor', 'dono'],
    curtir: ['leitor', 'dono'],
    denunciar: ['leitor', 'dono'],
    excluir: ['dono'],
    banir: ['dono'],
    verBanidos: ['dono'],
    desbanir: ['dono'],
    apagarConta: ['leitor', 'banido', 'dono'],
  };
  const papeis: Papel[] = ['visitante', 'leitor', 'banido', 'dono'];

  for (const [acao, permitidos] of Object.entries(tabela) as [Acao, Papel[]][]) {
    for (const papel of papeis) {
      const permitido = permitidos.includes(papel);
      test(`${papel} ${permitido ? 'pode' : 'não pode'} ${acao}, no que é de outra pessoa`, () => {
        expect(pode(papel, acao, deOutro)).toBe(permitido);
      });
    }
  }

  test('o leitor exclui o próprio comentário; o banido, não', () => {
    expect(pode('leitor', 'excluir', meu)).toBe(true);
    expect(pode('banido', 'excluir', meu)).toBe(false);
  });

  test('ninguém denuncia o próprio comentário', () => {
    expect(pode('leitor', 'denunciar', meu)).toBe(false);
    expect(pode('dono', 'denunciar', { meu: true, doDono: true })).toBe(false);
  });

  test('ninguém curte o próprio comentário', () => {
    expect(pode('leitor', 'curtir', meu)).toBe(false);
    expect(pode('dono', 'curtir', { meu: true, doDono: true })).toBe(false);
  });

  test('o dono não bane a si mesmo', () => {
    expect(pode('dono', 'banir', { meu: true, doDono: true })).toBe(false);
  });
});

describe('texto do comentário', () => {
  test('tira os espaços das pontas e mantém as quebras de linha', () => {
    expect(validarTexto('  oi\n\ntudo bem?  ')).toEqual({ texto: 'oi\n\ntudo bem?' });
  });

  test.each([['vazio', ''], ['só espaços', ' \n '], ['ausente', undefined], ['número', 3]])('recusa %s', (_, valor) => {
    expect(validarTexto(valor)).toEqual({ erro: 'Escreva alguma coisa antes de enviar.' });
  });

  test('aceita 5.000 caracteres e recusa 5.001', () => {
    expect(validarTexto('a'.repeat(5000))).toEqual({ texto: 'a'.repeat(5000) });
    expect(validarTexto('a'.repeat(5001))).toEqual({ erro: 'O comentário pode ter até 5.000 caracteres.' });
  });

  test('conta um emoji como um caractere', () => {
    expect(validarTexto('👍'.repeat(5000))).toEqual({ texto: '👍'.repeat(5000) });
  });
});

describe('limite por hora', () => {
  test('o quinto comentário passa e o sexto não', () => {
    expect(passouDoLimite('leitor', 4)).toBe(false);
    expect(passouDoLimite('leitor', 5)).toBe(true);
  });

  test('não vale para o dono', () => {
    expect(passouDoLimite('dono', 50)).toBe(false);
  });
});

describe('para onde voltar depois de entrar', () => {
  test.each([
    '/',
    '/conta',
    '/banidos',
    '/posts/entidade-rica',
    '/posts/entidade-rica#comentarios',
    '/artigos/entidade-rica#comentarios',
    '/en/articles/rich-entity#comentarios',
    '/notas/logs#comentarios',
    '/projetos/biblioteca#comentarios',
    '/en/notes/logs#comentarios',
    '/en/projects/library',
    '/posts/entidade-rica#curtir',
    '/en/notes/logs#curtir',
    '/projetos/biblioteca#c-0b8f2a64-9d3e-4c1a-8f57-1e2d3c4b5a69',
    '/en',
    '/en/account',
    '/en/posts/rich-entity',
    '/en/posts/rich-entity#comentarios',
    '/es',
    '/es/cuenta',
    '/es/posts/entidad-rica#comentarios',
    '/es/proyectos/biblioteca#curtir',
  ])('aceita %s', (volta) => {
    expect(voltaSegura(volta)).toBe(volta);
  });

  test.each([
    null,
    '',
    'https://outro.com',
    '//outro.com',
    '/\\outro.com',
    '/\t/outro.com',
    '/posts/../\\outro.com',
    '/api/sair',
    'javascript:alert(1)',
    '/en//outro.com',
    '/en/../x',
    '/en/posts/../../api/sair',
    '/enx',
    '/esx',
    '/es/../x',
    '/es/projetos/biblioteca',
    '/posts/entidade-rica#outra-coisa',
    '/posts/entidade-rica#c-"><script>',
  ])('troca %j pelo Início', (volta) => {
    expect(voltaSegura(volta)).toBe('/');
  });
});
