import { formatarData, somarDias } from "@/domains/orders/lib/datas";
import type { ChatOrder, DoubtTag } from "../types/doubt";

/** As quatro tags de contexto da dúvida (valor da API → rótulo). */
export const TAGS: ReadonlyArray<{ value: DoubtTag; label: string }> = [
  { value: "decoration", label: "Dúvida de decoração" },
  { value: "delivery_time", label: "Horário de entrega" },
  { value: "filling_change", label: "Alteração de recheio" },
  { value: "urgent_contact", label: "Contato urgente com cliente" },
];

/** Rótulo curto da tag (filtros, cartões e notificações). Tag desconhecida aparece como veio. */
const ROTULO_CURTO: Record<string, string> = {
  decoration: "Decoração",
  delivery_time: "Horário de entrega",
  filling_change: "Alteração de recheio",
  urgent_contact: "Contato urgente",
};

export const rotuloDaTag = (valor: string) => ROTULO_CURTO[valor] ?? valor;

const NOME_DO_CARGO: Record<string, string> = { superadmin: "Super Admin" };

/** Cargos para a tela: `superadmin` vira "Super Admin"; os demais aparecem como cadastrados. */
export function nomeDoCargo(roles: string[]): string {
  return roles.map((cargo) => NOME_DO_CARGO[cargo] ?? cargo).join(", ");
}

/** `Entrega hoje às 11:30`, `Entrega amanhã às 09:30` ou `Entrega 16/11 às 16:00`. */
export function entregaDaConversa(deliveryAt: string, hoje: string): string {
  const dia = deliveryAt.slice(0, 10);
  const hora = deliveryAt.slice(11, 16);
  if (dia === hoje) return `Entrega hoje às ${hora}`;
  if (dia === somarDias(hoje, 1)) return `Entrega amanhã às ${hora}`;
  return `Entrega ${formatarData(dia).slice(0, 5)} às ${hora}`;
}

/** "Bolo Frozen Encantado (2 andares)"; vários bolos ficam separados por " + ". */
export function tituloDoPedido(pedido: ChatOrder): string {
  if (pedido.items.length > 0) {
    return pedido.items
      .map((bolo) => `${bolo.title} (${bolo.tiersCount} ${bolo.tiersCount === 1 ? "andar" : "andares"})`)
      .join(" + ");
  }
  return pedido.cakeTitles.join(" + ");
}

export const LIMITE_DA_MENSAGEM = 600;
