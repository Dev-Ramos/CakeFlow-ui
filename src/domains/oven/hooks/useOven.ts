import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ORDERS_KEY } from "@/domains/orders/hooks/useOrders";
import { ovenApi } from "../api/ovenApi";
import type { ExtraLayersInput, LayerStatus, LayerTransition, OvenEventInput } from "../types/oven";

export const OVEN_KEY = ["oven"] as const;

export function useOvenStatus(enabled = true, refetchInterval?: number) {
  return useQuery({
    queryKey: [...OVEN_KEY, "status"],
    queryFn: ovenApi.status,
    enabled,
    refetchInterval,
  });
}

export function useOvenEvents(date: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...OVEN_KEY, "events", date ?? ""],
    queryFn: () => ovenApi.events(date as string),
    enabled: enabled && date !== undefined,
  });
}

export function useBakeQueue(date: string | undefined) {
  return useQuery({
    queryKey: [...OVEN_KEY, "queue", date ?? ""],
    queryFn: () => ovenApi.queue(date as string),
    enabled: date !== undefined,
    placeholderData: keepPreviousData,
  });
}

export function useCakeLayer(id: number | undefined) {
  return useQuery({
    queryKey: [...OVEN_KEY, "layer", id ?? 0],
    queryFn: () => ovenApi.layer(id as number),
    enabled: id !== undefined,
  });
}

/** Acender, encerrar ou reacender. Mudar o forno muda o que a fila permite: recarrega tudo do forno. */
export function useToggleOven() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OvenEventInput) => ovenApi.toggle(input),
    // A tela trata os conflitos (`oven_already_*`) e mostra o erro ela mesma.
    meta: { silenciarToast: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: OVEN_KEY }),
  });
}

/** Colocar no forno / tirar do forno. Também muda o status do pedido (`in_production`). */
export function useLayerTransition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, to, from }: { id: number; to: LayerTransition; from: LayerStatus }) =>
      ovenApi.transition(id, to, from),
    meta: { silenciarToast: true },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: OVEN_KEY }),
        queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
      ]);
    },
  });
}

export function useCreateExtras() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ExtraLayersInput) => ovenApi.createExtras(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...OVEN_KEY, "queue"] }),
  });
}
