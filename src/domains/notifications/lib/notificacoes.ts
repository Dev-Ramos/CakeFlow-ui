import type { Notification } from "../types/notification";

/** Título da notificação: quem fez e em qual pedido. */
export function tituloDaNotificacao(notificacao: Notification): string {
  const quem = notificacao.actor?.name ?? "Alguém";
  return notificacao.kind === "question_chat_created"
    ? `Nova dúvida de ${quem} sobre ${notificacao.order.code}`
    : `${quem} enviou uma mensagem no ${notificacao.order.code}`;
}

/** Para onde o clique leva: o chat, ou a lista de notificações quando o chat não está mais acessível. */
export function destinoDaNotificacao(notificacao: Notification): string {
  return notificacao.chatId !== null ? `/duvidas/${notificacao.chatId}` : "/notificacoes";
}
