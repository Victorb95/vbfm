import { expect, test } from 'vitest';
import { formatarData, lerData } from '../../src/conteudo/datas';

test('mostra o dia escrito no texto', () => {
  expect(formatarData(lerData('2026-12-27'))).toBe('27 de dezembro de 2026');
});

test('mostra o mesmo dia quando o YAML já entrega uma data', () => {
  expect(formatarData(lerData(new Date('2026-12-27')))).toBe('27 de dezembro de 2026');
});

test.each(['12/05/2026', '2026-02-31', '', undefined, new Date('x')])('recusa a data %s', (valor) => {
  expect(() => lerData(valor)).toThrow('use o formato AAAA-MM-DD');
});

test('mostra a data em inglês', () => {
  expect(formatarData(lerData('2026-12-27'), 'en')).toBe('December 27, 2026');
});

test('mostra a data em espanhol', () => {
  expect(formatarData(lerData('2026-12-27'), 'es')).toBe('27 de diciembre de 2026');
});
