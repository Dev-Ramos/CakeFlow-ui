import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NOTIFICATIONS_KEY } from "@/domains/notifications/hooks/useNotifications";
import { doubtsApi } from "../api/doubtsApi";
import type { ChatInput, ChatListParams } from "../types/doubt";

export const DOUBTS_KEY = ["doubts"] as const;

/** Não há tempo real na F5: a lista e o chat aberto recarregam sozinhos nestes intervalos. */
const LISTA_A_CADA_MS = 30_000;
const CHAT_A_CADA_MS = 10_000;

export function useChats(params: ChatListParams) {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "list", params],
    queryFn: () => doubtsApi.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: LISTA_A_CADA_MS,
  });
}

export function useChat(id: number) {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "detail", id],
    queryFn: () => doubtsApi.get(id),
    refetchInterval: CHAT_A_CADA_MS,
  });
}

export function useMessages(chatId: number) {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "messages", chatId],
    queryFn: () => doubtsApi.messages(chatId),
    refetchInterval: CHAT_A_CADA_MS,
  });
}

/** Cria o chat (ou soma a mensagem ao que já existia). Gera notificação para o destinatário. */
export function useCreateChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChatInput) => doubtsApi.create(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: DOUBTS_KEY }),
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
  });
}

export function useSendMessage(chatId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => doubtsApi.send(chatId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DOUBTS_KEY }),
  });
}

/** Abrir o chat marca as mensagens e as notificações dele como lidas. Falhar aqui não atrapalha a leitura. */
export function useMarkChatRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (chatId: number) => doubtsApi.markRead(chatId),
    meta: { silenciarToast: true },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: DOUBTS_KEY }),
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
  });
}

/** Usuários que podem responder (com `questions.index` e `questions.create`), com busca no servidor. */
export function useRecipientOptions(search = "") {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "recipients", search],
    queryFn: () => doubtsApi.recipients(search),
    placeholderData: keepPreviousData,
  });
}

/** Pedidos para o modal, sem exigir `orders.*`. */
export function useOrderOptions(search = "") {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "orders", search],
    queryFn: () => doubtsApi.orders(search),
    placeholderData: keepPreviousData,
  });
}

/** Filtro "Usuário" do Super Admin: quem participa de algum chat. */
export function useParticipantOptions(search = "", enabled = true) {
  return useQuery({
    queryKey: [...DOUBTS_KEY, "participants", search],
    queryFn: () => doubtsApi.participants(search),
    enabled,
    placeholderData: keepPreviousData,
  });
}
