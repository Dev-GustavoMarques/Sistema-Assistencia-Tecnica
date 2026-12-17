// Logo da loja que sai no topo dos comprovantes.
// Ela NÃO fica no código (o repositório é público): a pessoa carrega pela aba Configurações, e a imagem fica
// guardada no navegador (como "data URL") e entra no backup junto com o resto da configuração.

// Tamanho máximo (em caracteres) da imagem guardada. Com 300 px de lado, um PNG fica bem abaixo disso;
// o limite só protege o localStorage (cerca de 5 MB para tudo) contra arquivos enormes vindos de um backup.
export const LOGO_MAX = 250000;
// Lado (px) em que a imagem é reduzida ao carregar. Dá para imprimir nítida em ~25 mm.
export const LOGO_LADO = 300;

// Aceita só imagem PNG, JPEG ou WebP em base64 e dentro do limite. Qualquer outra coisa vira "" (sem logo).
export function logoValida(v) {
  return typeof v === "string" && v.length <= LOGO_MAX && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : "";
}
