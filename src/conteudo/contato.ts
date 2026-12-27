export function enderecoDeEmail(email: string, assunto: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(assunto)}`;
}
