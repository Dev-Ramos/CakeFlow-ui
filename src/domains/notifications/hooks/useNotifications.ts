import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api/notificationsApi";
import type { NotificationParams } from "../types/notification";

export const NOTIFICATIONS_KEY = ["notifications"] as const;

/** O sino e o selo do menu consultam o contador neste intervalo (não há tempo real na F5). */
const ATUALIZAR_A_CADA_MS = 45_000;

export function useNotifications(params: NotificationParams, enabled = true) {
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "list", params],
    queryFn: () => notificationsApi.list(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Contadores do sino (`notifications`) e do item Dúvidas do menu (`chats`), recarregados a cada 45 s. */
export function useUnreadCounts() {
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "unread_count"],
    queryFn: notificationsApi.unreadCounts,
    refetchInterval: ATUALIZAR_A_CADA_MS,
  });
}

/** Opções do filtro "Remetente" (busca no servidor). */
export function useNotificationActors(search = "") {
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "actors", search],
    queryFn: () => notificationsApi.actors(search),
    placeholderData: keepPreviousData,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    // Marcar como lida é um efeito colateral de abrir o chat: se falhar, o chat abre do mesmo jeito.
    meta: { silenciarToast: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.readAll,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}
