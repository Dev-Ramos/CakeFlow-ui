/**
 * A API trabalha em centavos (inteiro); a tela mostra reais. A máscara dos campos e a
 * conversão do texto digitado ficam em `formatadores.ts` (`mascararMoeda`, `limparMoeda`).
 */

const FORMATO = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** `4500` → `R$ 45,00` (o espaço é o inseparável do `Intl`). */
export function formatarReais(centavos: number): string {
  return FORMATO.format(centavos / 100);
}
