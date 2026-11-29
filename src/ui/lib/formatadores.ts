/**
 * Máscaras de campos de texto e as funções que tiram a máscara antes de enviar à API.
 * As máscaras são aplicadas a cada tecla (e em textos colados), então aceitam texto
 * parcial e qualquer lixo: o que não é dígito é descartado.
 */

/** `"(11) 98888-1111"` → `"11988881111"`. */
export function apenasDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

// ── Telefone ────────────────────────────────────────────────────────────────

/** DDD + 9 dígitos (celular). Acima disso a máscara corta. */
export const MAX_DIGITOS_TELEFONE = 11;

/** `"(11) 98888-1111"` tem 15 caracteres: serve de `maxLength` do campo. */
export const TAMANHO_TELEFONE_MASCARADO = 15;

/**
 * Máscara progressiva de telefone com DDD, limitada a 11 dígitos:
 * `"11"` → `"(11"`, `"119888"` → `"(11) 9888"`,
 * `"1133334444"` → `"(11) 3333-4444"` (fixo), `"11988881111"` → `"(11) 98888-1111"` (celular).
 */
export function mascararTelefone(texto: string): string {
  const d = apenasDigitos(texto).slice(0, MAX_DIGITOS_TELEFONE);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = `(${d.slice(0, 2)}) `;
  const numero = d.slice(2);
  if (numero.length <= 4) return ddd + numero;
  // Até 10 dígitos o hífen fica depois do 4º do número (fixo); com 11, depois do 5º (celular).
  const corte = d.length === MAX_DIGITOS_TELEFONE ? 5 : 4;
  return `${ddd}${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/** Tira a máscara do telefone para a API: só os dígitos, no máximo 11. */
export function limparTelefone(texto: string): string {
  return apenasDigitos(texto).slice(0, MAX_DIGITOS_TELEFONE);
}

// ── Dinheiro (reais) ────────────────────────────────────────────────────────

/** Até `9.999.999,99`: 9 dígitos, contando os centavos. */
export const MAX_DIGITOS_MOEDA = 9;

const MILHAR = /\B(?=(\d{3})+(?!\d))/g;

/**
 * Máscara de valor em reais, preenchida da direita para a esquerda como numa maquininha:
 * `"4"` → `"0,04"`, `"4550"` → `"45,50"`, `"123456"` → `"1.234,56"`. Sem o `R$` (a tela
 * mostra o símbolo ao lado ou no rótulo). Limitada a {@link MAX_DIGITOS_MOEDA} dígitos.
 *
 * Apagar até não sobrar valor deixa o campo vazio (valor "não configurado"); para digitar
 * zero, basta um `0` no campo vazio, que vira `"0,00"`.
 */
export function mascararMoeda(texto: string): string {
  const bruto = apenasDigitos(texto);
  const d = bruto.replace(/^0+/, "").slice(0, MAX_DIGITOS_MOEDA);
  if (d === "") return bruto.length === 1 ? "0,00" : "";
  const centavos = d.padStart(3, "0");
  const reais = centavos.slice(0, -2).replace(MILHAR, ".");
  return `${reais},${centavos.slice(-2)}`;
}

/** Centavos (inteiro, como a API usa) → texto mascarado. `4550` → `"45,50"`, `null` → `""`. */
export function centavosParaMoeda(centavos: number | null | undefined): string {
  if (centavos === null || centavos === undefined) return "";
  const d = String(Math.round(centavos)).padStart(3, "0");
  const reais = d.slice(0, -2).replace(/^0+(?=\d)/, "").replace(MILHAR, ".");
  return `${reais},${d.slice(-2)}`;
}

/**
 * Tira a máscara do valor para a API: `"1.234,56"` → `123456` (centavos). Campo vazio vira
 * `NaN`; quem chama decide se é obrigatório ou se vazio significa `null`.
 */
export function limparMoeda(texto: string): number {
  const d = apenasDigitos(texto);
  return d === "" ? Number.NaN : Number(d);
}
