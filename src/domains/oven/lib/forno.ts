import type { OvenEvent, OvenState } from "../types/oven";

/** Rótulos do estado do forno (contrato, seção 1). */
export const ROTULO_DO_ESTADO: Record<OvenState, string> = {
  not_lit: "Forno ainda não aceso",
  active: "Forno ativo",
  closed: "Forno encerrado hoje",
};

/** `2026-11-29T07:02:11-03:00` → `07:02` (a hora do ateliê, sem passar pelo fuso do navegador). */
export function hora(iso: string): string {
  return iso.slice(11, 16);
}

/** `2026-11-29` + `n` dias, sem fuso (aritmética no calendário). */
export function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

export interface EventoDoHistorico extends OvenEvent {
  /** `active` depois de um `closed` no mesmo dia. */
  reacendido: boolean;
}

/** Marca os reacendimentos (a lista vem do mais antigo para o mais novo). */
export function marcarReacendimentos(eventos: OvenEvent[]): EventoDoHistorico[] {
  return eventos.map((evento, i) => ({
    ...evento,
    reacendido: evento.status === "active" && eventos.slice(0, i).some((e) => e.status === "closed"),
  }));
}

/** O que a fila mostra de uma camada de pedido: "Bolo 1 • Andar 2 • Camada 1". */
export function posicaoDaCamada(camada: {
  itemPosition: number | null;
  tierLevel: number | null;
  layerIndex: number;
}): string {
  return [
    camada.itemPosition !== null && `Bolo ${camada.itemPosition}`,
    camada.tierLevel !== null && `Andar ${camada.tierLevel}`,
    `Camada ${camada.layerIndex}`,
  ]
    .filter(Boolean)
    .join(" • ");
}
