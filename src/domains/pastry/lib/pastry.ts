import { formatarData, somarDias } from "@/domains/orders/lib/datas";
import type { CakeStatus, CakeTransition, QueueCake } from "../types/pastry";

export type Variante = "confeiteiro" | "decoracao";

/** Todos os status do bolo, na ordem do ciclo de vida: são os chips de etapa das duas listas. */
export const ETAPAS: CakeStatus[] = [
  "waiting_fillment",
  "filled",
  "decorating",
  "iced",
  "decorated",
  "cancelation_in_progress",
  "canceled",
];

/** Etapas marcadas ao abrir cada lista (o padrão da API). */
export const ETAPAS_INICIAIS: Record<Variante, CakeStatus[]> = {
  confeiteiro: ["waiting_fillment", "filled", "decorating", "iced"],
  decoracao: ["waiting_fillment", "filled", "decorating", "iced"],
};

/** O bolo entra no chip da etapa pelo status da lista; o de cancelamento também tem o seu chip. */
export function casaComEtapa(bolo: QueueCake, etapa: CakeStatus): boolean {
  return etapa === "cancelation_in_progress" ? bolo.canceling : bolo.listStatus === etapa;
}

/** Mover o bolo (recheio e glacê) é do confeiteiro: `items.update_status`. */
export const PERMISSAO_DA_TRANSICAO = "items.update_status";

/** Concluir ou reabrir uma decoração: designer e confeiteiro. */
export const PERMISSAO_DA_DECORACAO = "items.update_decoration_status";

/** O botão único de avanço da lista do confeiteiro, pelo próximo status do bolo. */
export function rotuloDaAcao(para: CakeTransition): string {
  switch (para) {
    case "filled":
      return "Marcar como recheado";
    case "decorating":
      return "Iniciar glacê";
    case "iced":
      return "Glacê pronto";
  }
}

/** Decorações concluídas e total (para o selo "Decorações 2/3" do bolo glaçado). */
export function progressoDasDecoracoes(bolo: QueueCake): { feitas: number; total: number } {
  return {
    feitas: bolo.decorations.filter((d) => d.status === "done").length,
    total: bolo.decorations.length,
  };
}

/** Hora de entrega do bolo; a de outro dia vem com a data. */
export function entregaDoBolo(bolo: QueueCake, hoje: string): string {
  const dia = bolo.order.deliveryAt.slice(0, 10);
  return `${dia === hoje ? "" : `${formatarData(dia)} `}${bolo.order.deliveryAt.slice(11, 16)}`;
}

/** `filled` só vale com todas as camadas assadas (`layers_not_baked`). */
export const camadasPendentes = (bolo: QueueCake) => bolo.layers.baked < bolo.layers.total;

export type PeriodoPredefinido = "ontem" | "hoje" | "amanha" | "personalizado";

/** Dia(s) de entrega do período (`from` e `to` inclusive). O personalizado traz as datas escolhidas. */
export function intervaloDoPeriodo(
  periodo: PeriodoPredefinido,
  hoje: string,
  personalizado: { from: string; to: string },
): { from: string; to: string } {
  switch (periodo) {
    case "ontem":
      return { from: somarDias(hoje, -1), to: somarDias(hoje, -1) };
    case "hoje":
      return { from: hoje, to: hoje };
    case "amanha":
      return { from: somarDias(hoje, 1), to: somarDias(hoje, 1) };
    case "personalizado":
      return personalizado;
  }
}

export interface Resumo {
  atrasados: number;
  /** Ainda com camada no forno ou por assar (e não atrasados). */
  fornoPendente: number;
  /** O resto: nem atrasado nem esperando o forno. */
  noPrazo: number;
}

/** Cada bolo conta uma vez, na primeira que valer: atrasado, forno pendente, no prazo. */
export function resumir(bolos: QueueCake[]): Resumo {
  const resumo: Resumo = { atrasados: 0, fornoPendente: 0, noPrazo: 0 };
  for (const bolo of bolos) {
    if (bolo.order.late) resumo.atrasados += 1;
    else if (camadasPendentes(bolo)) resumo.fornoPendente += 1;
    else resumo.noPrazo += 1;
  }
  return resumo;
}
