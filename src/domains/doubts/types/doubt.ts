/**
 * Contratos das dúvidas (chats) — `docs/API-duvidas.md` da API. Campos em inglês e snake_case
 * no JSON; o mapeamento para o modelo do front fica em `api/doubtsApi.ts`.
 */
import type { PageMeta, PageParams } from "@/services/http/pagination";

export type DoubtTag = "decoration" | "delivery_time" | "filling_change" | "urgent_contact";

/** Papel de quem consulta no chat; `null` é o Super Admin só observando. */
export type MyRole = "asker" | "recipient" | null;

export interface PessoaPayload {
  id: number;
  name: string;
  roles?: string[];
  image_url?: string | null;
}

export interface Pessoa {
  id: number;
  name: string;
  /** Nomes dos cargos como estão cadastrados (o do Super Admin é `superadmin`). */
  roles: string[];
  imageUrl: string | null;
}

export interface ChatOrderPayload {
  id: number;
  code: string;
  customer_name: string;
  status: string;
  delivery_at: string;
  cake_titles?: string[];
  /** Só no cabeçalho do chat (`GET /question_chats/:id`). */
  items?: Array<{ id: number; position: number; title: string; tiers_count: number }>;
}

export interface ChatPayload {
  id: number;
  order: ChatOrderPayload;
  asker: PessoaPayload | null;
  recipient: PessoaPayload | null;
  tags: string[];
  my_role: MyRole;
  messages_count: number;
  unread_count: number;
  last_message: {
    id: number;
    body: string;
    author: { id: number; name: string } | null;
    created_at: string;
  } | null;
  created_at: string;
  can_reply?: boolean;
}

export interface MessagePayload {
  id: number;
  body: string;
  created_at: string;
  author: PessoaPayload | null;
}

export interface ChatOrder {
  id: number;
  code: string;
  customerName: string;
  status: string;
  deliveryAt: string;
  cakeTitles: string[];
  items: Array<{ id: number; position: number; title: string; tiersCount: number }>;
}

export interface Chat {
  id: number;
  order: ChatOrder;
  asker: Pessoa | null;
  recipient: Pessoa | null;
  tags: string[];
  myRole: MyRole;
  messagesCount: number;
  /** Mensagens que o usuário ainda não viu (0 para quem só observa). */
  unreadCount: number;
  lastMessage: { id: number; body: string; authorName: string | null; createdAt: string } | null;
  createdAt: string;
  /** Tem `questions.create`: pode responder neste chat. */
  canReply: boolean;
}

export interface Message {
  id: number;
  body: string;
  createdAt: string;
  author: Pessoa | null;
}

export interface ChatPage {
  data: Chat[];
  /** `unreadChats`: chats com mensagem não vista (selo do menu). */
  meta: PageMeta & { unreadChats: number };
}

/** Filtros de `GET /question_chats`. Os de usuário, data, situação e tag só valem com `questions.read_all`. */
export interface ChatListParams extends PageParams {
  search?: string;
  unread?: boolean;
  role?: "asker" | "recipient";
  userId?: number;
  askerId?: number;
  recipientId?: number;
  /** `AAAA-MM-DD`, sobre a última mensagem. */
  from?: string;
  to?: string;
  orderStatus?: string[];
  tags?: string[];
}

export interface ChatInput {
  orderId: number;
  recipientId: number;
  tags: DoubtTag[];
  body: string;
}

/** Item das opções do modal e dos filtros (`{ value, label, hint }`). */
export interface OpcaoDeDuvida {
  value: number;
  label: string;
  hint?: string;
}
