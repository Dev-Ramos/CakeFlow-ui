import { paraPessoa } from "@/domains/doubts/api/doubtsApi";
import { api } from "@/services/http/api";
import type { PageMeta } from "@/services/http/pagination";
import type {
  Notification,
  NotificationPage,
  NotificationParams,
  NotificationPayload,
  OpcaoDeRemetente,
  UnreadCounts,
} from "../types/notification";

const CAMINHO = "/notifications";

function paraNotificacao(p: NotificationPayload): Notification {
  return {
    id: p.id,
    kind: p.kind,
    readAt: p.read_at,
    createdAt: p.created_at,
    actor: paraPessoa(p.actor),
    chatId: p.question_chat_id,
    messageId: p.question_message_id,
    order: { id: p.order.id, code: p.order.code, customerName: p.order.customer_name },
    tags: p.tags,
    excerpt: p.excerpt,
  };
}

export const notificationsApi = {
  list: async (params: NotificationParams): Promise<NotificationPage> => {
    const { data } = await api.get<{ data: NotificationPayload[]; meta: PageMeta & { unread_count?: number } }>(CAMINHO, {
      params: {
        page: params.page,
        limit: params.limit,
        unread: params.unread || undefined,
        search: params.search,
        order_search: params.orderSearch,
        actor_id: params.actorId,
        tags: params.tags,
        from: params.from,
        to: params.to,
      },
      // `tags[]=a&tags[]=b`, como o Rails espera.
      paramsSerializer: { indexes: false },
    });
    return {
      data: data.data.map(paraNotificacao),
      meta: { ...data.meta, unreadCount: data.meta.unread_count ?? 0 },
    };
  },

  unreadCounts: async (): Promise<UnreadCounts> => {
    const { data } = await api.get<{ unread_notifications: number; unread_chats: number }>(`${CAMINHO}/unread_count`);
    return { notifications: data.unread_notifications, chats: data.unread_chats };
  },

  markRead: async (id: number): Promise<void> => {
    await api.patch(`${CAMINHO}/${id}/read`);
  },

  /** Só baixa as notificações; o contador de chats não lidos zera ao abrir cada chat. */
  readAll: async (): Promise<void> => {
    await api.post(`${CAMINHO}/read_all`);
  },

  /** Opções do filtro "Remetente": quem já notificou o usuário. */
  actors: async (search?: string): Promise<OpcaoDeRemetente[]> => {
    const termo = search?.trim();
    const { data } = await api.get<{ data: Array<{ value: number; label: string; hint?: string | null }> }>(
      `${CAMINHO}/actors`,
      { params: termo ? { search: termo } : undefined },
    );
    return data.data.map(({ value, label, hint }) => ({ value, label, hint: hint ?? undefined }));
  },
};
