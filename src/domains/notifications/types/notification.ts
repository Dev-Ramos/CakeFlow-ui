/**
 * Contratos das notificações internas — `docs/API-duvidas.md` da API. Só as do próprio usuário.
 */
import type { PageMeta, PageParams } from "@/services/http/pagination";
import type { Pessoa, PessoaPayload } from "@/domains/doubts/types/doubt";

export type NotificationKind = "question_chat_created" | "question_message_created";

export interface NotificationPayload {
  id: number;
  kind: NotificationKind;
  read_at: string | null;
  created_at: string;
  actor: PessoaPayload | null;
  /** `null` quando o usuário não pode mais ver o chat. */
  question_chat_id: number | null;
  question_message_id: number | null;
  order: { id: number; code: string; customer_name: string };
  tags: string[];
  excerpt: string;
}

export interface Notification {
  id: number;
  kind: NotificationKind;
  readAt: string | null;
  createdAt: string;
  actor: Pessoa | null;
  chatId: number | null;
  messageId: number | null;
  order: { id: number; code: string; customerName: string };
  tags: string[];
  excerpt: string;
}

export interface NotificationPage {
  data: Notification[];
  /** `unreadCount`: todas as não lidas do usuário, não só as da página. */
  meta: PageMeta & { unreadCount: number };
}

export interface NotificationParams extends PageParams {
  unread?: boolean;
  search?: string;
  /** Código do pedido ou nome do cliente. */
  orderSearch?: string;
  actorId?: number;
  tags?: string[];
  from?: string;
  to?: string;
}

/** `unread_notifications`: sino; `unread_chats`: selo do item Dúvidas do menu. */
export interface UnreadCounts {
  notifications: number;
  chats: number;
}

export interface OpcaoDeRemetente {
  value: number;
  label: string;
  hint?: string;
}
