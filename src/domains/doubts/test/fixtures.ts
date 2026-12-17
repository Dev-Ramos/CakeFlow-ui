import type { ChatPayload, MessagePayload, PessoaPayload } from "../types/doubt";

/** O usuário logado dos testes (`auth/test/fixtures`): id 2, Super Admin. */
export const eu: PessoaPayload = { id: 2, name: "Super Admin", roles: ["superadmin"], image_url: null };
export const julia: PessoaPayload = { id: 4, name: "Júlia", roles: ["Confeiteiro"], image_url: null };
export const paula: PessoaPayload = { id: 5, name: "Paula", roles: ["Designer"], image_url: null };

const pedido = {
  id: 12,
  code: "PED-0012",
  customer_name: "Ana Souza",
  status: "booked",
  delivery_at: "2026-11-14T09:00:00-03:00",
  cake_titles: ["Bolo Frozen Encantado"],
};

/** Eu perguntei para a Júlia, sem mensagens novas. */
export const chatQueFiz: ChatPayload = {
  id: 7,
  order: pedido,
  asker: eu,
  recipient: julia,
  tags: ["decoration"],
  my_role: "asker",
  messages_count: 2,
  unread_count: 0,
  last_message: {
    id: 31,
    body: "Pode manter rosa claro no detalhe.",
    author: { id: 4, name: "Júlia" },
    created_at: "2026-11-14T10:14:00-03:00",
  },
  created_at: "2026-11-14T09:58:00-03:00",
};

/** A Júlia perguntou para mim, com 2 mensagens não vistas. */
export const chatParaMim: ChatPayload = {
  id: 8,
  order: { ...pedido, id: 15, code: "PED-0015", customer_name: "Carlos Eduardo", cake_titles: ["Classic Vintage Cake"] },
  asker: julia,
  recipient: eu,
  tags: ["delivery_time"],
  my_role: "recipient",
  messages_count: 2,
  unread_count: 2,
  last_message: {
    id: 40,
    body: "Cliente pediu para antecipar a entrega.",
    author: { id: 4, name: "Júlia" },
    created_at: "2026-11-14T09:45:00-03:00",
  },
  created_at: "2026-11-14T09:40:00-03:00",
};

/** Conversa entre outras duas pessoas, vista pelo Super Admin só como observador. */
export const chatObservado: ChatPayload = {
  id: 9,
  order: { ...pedido, id: 17, code: "PED-0017", customer_name: "Marina Silva", cake_titles: ["Drip Cake"] },
  asker: julia,
  recipient: paula,
  tags: ["decoration", "filling_change"],
  my_role: null,
  messages_count: 1,
  unread_count: 0,
  last_message: {
    id: 50,
    body: "Os morangos já chegaram?",
    author: { id: 4, name: "Júlia" },
    created_at: "2026-11-13T17:20:00-03:00",
  },
  created_at: "2026-11-13T17:20:00-03:00",
};

export const chatDePedidoCancelado: ChatPayload = {
  ...chatQueFiz,
  id: 10,
  order: { ...pedido, id: 13, code: "PED-0013", customer_name: "Bruno Lima", status: "canceled" },
};

/** Cabeçalho do chat: a lista mais os bolos do pedido e a permissão de responder. */
export function detalheDoChat(chat: ChatPayload, canReply = true): ChatPayload {
  return {
    ...chat,
    can_reply: canReply,
    order: { ...chat.order, items: [{ id: 31, position: 1, title: chat.order.cake_titles?.[0] ?? "Bolo", tiers_count: 2 }] },
  };
}

export const mensagensDoChat: MessagePayload[] = [
  {
    id: 30,
    body: "A cliente quer mudar a cor do glacê?",
    created_at: "2026-11-14T09:58:00-03:00",
    author: julia,
  },
  {
    id: 31,
    body: "Pode manter rosa claro no detalhe.",
    created_at: "2026-11-14T10:05:00-03:00",
    author: eu,
  },
];

export function paginado<T>(itens: T[], extra: Record<string, unknown> = {}) {
  return { data: itens, meta: { page: 1, limit: 20, count: itens.length, pages: 1, ...extra } };
}
