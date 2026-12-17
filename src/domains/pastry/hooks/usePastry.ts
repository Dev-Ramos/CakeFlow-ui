import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ORDERS_KEY } from "@/domains/orders/hooks/useOrders";
import { pastryApi } from "../api/pastryApi";
import type { DecorationStatus } from "@/domains/orders/types/order";
import type { CakeStatus, CakeTransition, QueueParams } from "../types/pastry";

export const PASTRY_KEY = ["pastry"] as const;

export function useConfectionerQueue(params: QueueParams) {
  return useQuery({
    queryKey: [...PASTRY_KEY, "confectioner", params],
    queryFn: () => pastryApi.confectionerQueue(params),
    placeholderData: keepPreviousData,
  });
}

export function useDecorationQueue(params: QueueParams) {
  return useQuery({
    queryKey: [...PASTRY_KEY, "decoration", params],
    queryFn: () => pastryApi.decorationQueue(params),
    placeholderData: keepPreviousData,
  });
}

/** Linha do tempo do bolo, só buscada com o modal de detalhes aberto. */
export function useItemEvents(itemId: number) {
  return useQuery({
    queryKey: [...PASTRY_KEY, "events", itemId],
    queryFn: () => pastryApi.itemEvents(itemId),
  });
}

/** Conclui ou reabre uma decoração. Concluir a última de um bolo glaçado o confeita e pode concluir o pedido. */
export function useDecorationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, decorationId, status }: { itemId: number; decorationId: number; status: DecorationStatus }) =>
      pastryApi.setDecorationStatus(itemId, decorationId, status),
    // A tela trata `cake_not_iced` e o cancelamento e mostra o erro ela mesma.
    meta: { silenciarToast: true },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PASTRY_KEY }),
        queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
      ]);
    },
  });
}

/** Avança o bolo uma etapa. Também muda o status do pedido (ex.: `waiting_pickup`). */
export function useCakeTransition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, to, from }: { id: number; to: CakeTransition; from: CakeStatus }) =>
      pastryApi.transition(id, to, from),
    // A tela trata os conflitos (`stale_status`, cancelamento) e mostra o erro ela mesma.
    meta: { silenciarToast: true },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PASTRY_KEY }),
        queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
      ]);
    },
  });
}
