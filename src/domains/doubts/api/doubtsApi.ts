import { api } from "@/services/http/api";
import type { PageMeta } from "@/services/http/pagination";
import type {
  Chat,
  ChatInput,
  ChatListParams,
  ChatPage,
  ChatPayload,
  Message,
  MessagePayload,
  OpcaoDeDuvida,
  Pessoa,
  PessoaPayload,
} from "../types/doubt";

const CAMINHO = "/question_chats";

/** Pessoa da API; `null` quando o usuário foi removido. Também usada pelas notificações. */
export function paraPessoa(p: PessoaPayload | null | undefined): Pessoa | null {
  if (!p) return null;
  return { id: p.id, name: p.name, roles: p.roles ?? [], imageUrl: p.image_url ?? null };
}

function paraChat(p: ChatPayload): Chat {
  return {
    id: p.id,
    order: {
      id: p.order.id,
      code: p.order.code,
      customerName: p.order.customer_name,
      status: p.order.status,
      deliveryAt: p.order.delivery_at,
      cakeTitles: p.order.cake_titles ?? [],
      items: (p.order.items ?? []).map((i) => ({
        id: i.id,
        position: i.position,
        title: i.title,
        tiersCount: i.tiers_count,
      })),
    },
    asker: paraPessoa(p.asker),
    recipient: paraPessoa(p.recipient),
    tags: p.tags,
    myRole: p.my_role,
    messagesCount: p.messages_count,
    unreadCount: p.unread_count,
    lastMessage: p.last_message && {
      id: p.last_message.id,
      body: p.last_message.body,
      authorName: p.last_message.author?.name ?? null,
      createdAt: p.last_message.created_at,
    },
    createdAt: p.created_at,
    canReply: p.can_reply ?? false,
  };
}

function paraMensagem(p: MessagePayload): Message {
  return { id: p.id, body: p.body, createdAt: p.created_at, author: paraPessoa(p.author) };
}

interface OpcaoPayload {
  value: number;
  label: string;
  hint?: string | null;
}

/** `GET /question_chats/<rota>?search=` → `{ data: [{ value, label, hint }] }`. */
async function buscarOpcoes(rota: string, search?: string): Promise<OpcaoDeDuvida[]> {
  const termo = search?.trim();
  const { data } = await api.get<{ data: OpcaoPayload[] }>(`${CAMINHO}/${rota}`, {
    params: termo ? { search: termo } : undefined,
  });
  return data.data.map(({ value, label, hint }) => ({ value, label, hint: hint ?? undefined }));
}

export const doubtsApi = {
  list: async (params: ChatListParams): Promise<ChatPage> => {
    const { data } = await api.get<{ data: ChatPayload[]; meta: PageMeta & { unread_chats?: number } }>(CAMINHO, {
      params: {
        page: params.page,
        limit: params.limit,
        search: params.search,
        unread: params.unread || undefined,
        role: params.role,
        user_id: params.userId,
        asker_id: params.askerId,
        recipient_id: params.recipientId,
        from: params.from,
        to: params.to,
        order_status: params.orderStatus,
        tags: params.tags,
      },
      // `tags[]=a&tags[]=b`, como o Rails espera (`indexes: null` tiraria os colchetes).
      paramsSerializer: { indexes: false },
    });
    return {
      data: data.data.map(paraChat),
      meta: { ...data.meta, unreadChats: data.meta.unread_chats ?? 0 },
    };
  },

  get: async (id: number): Promise<Chat> => paraChat((await api.get<ChatPayload>(`${CAMINHO}/${id}`)).data),

  messages: async (id: number): Promise<Message[]> => {
    const { data } = await api.get<{ data: MessagePayload[] }>(`${CAMINHO}/${id}/messages`);
    return data.data.map(paraMensagem);
  },

  /** `201` chat novo; `200` já existia chat da mesma tripla (pedido, remetente, destinatário) e a mensagem foi somada. */
  create: async (input: ChatInput): Promise<{ chat: Chat; reaproveitado: boolean }> => {
    const resposta = await api.post<ChatPayload>(CAMINHO, {
      question_chat: {
        order_id: input.orderId,
        recipient_id: input.recipientId,
        tags: input.tags,
        body: input.body,
      },
    });
    return { chat: paraChat(resposta.data), reaproveitado: resposta.status === 200 };
  },

  send: async (id: number, body: string): Promise<Message> =>
    paraMensagem((await api.post<MessagePayload>(`${CAMINHO}/${id}/messages`, { message: { body } })).data),

  markRead: async (id: number): Promise<void> => {
    await api.post(`${CAMINHO}/${id}/read`);
  },

  recipients: (search?: string) => buscarOpcoes("recipients", search),
  orders: (search?: string) => buscarOpcoes("orders", search),
  participants: (search?: string) => buscarOpcoes("participants", search),
};
