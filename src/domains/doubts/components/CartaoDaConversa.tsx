import { CalendarDays, Clock, Eye, XCircle } from "lucide-react";
import { Link } from "react-router";
import { hojeEmSaoPaulo } from "@/domains/orders/lib/datas";
import { Badge } from "@/ui/components/Badge";
import { Contador } from "@/ui/components/Contador";
import { cn } from "@/ui/lib/cn";
import { quandoNaLista } from "@/ui/lib/quando";
import { entregaDaConversa, nomeDoCargo, rotuloDaTag } from "../lib/doubts";
import type { Chat, Pessoa } from "../types/doubt";

interface Props {
  conversa: Chat;
  ativa: boolean;
  /** Super Admin: mostra o cargo ao lado de cada nome (ele vê conversas de todo mundo). */
  comCargos: boolean;
}

function nomeDaPessoa(pessoa: Pessoa | null, comCargos: boolean): string {
  if (!pessoa) return "Usuário removido";
  return comCargos && pessoa.roles.length > 0 ? `${pessoa.name} (${nomeDoCargo(pessoa.roles)})` : pessoa.name;
}

/** Uma conversa na lista da esquerda: pedido, de quem para quem, tags, última mensagem e entrega. */
export function CartaoDaConversa({ conversa, ativa, comCargos }: Props) {
  const { order } = conversa;
  const cancelado = order.status === "canceled";
  const naoLida = conversa.unreadCount > 0;
  const hoje = hojeEmSaoPaulo();
  const entrega = entregaDaConversa(order.deliveryAt, hoje);
  const entregaHoje = !cancelado && order.deliveryAt.slice(0, 10) === hoje;

  return (
    <Link
      to={`/duvidas/${conversa.id}`}
      aria-current={ativa ? "true" : undefined}
      className={cn(
        "block rounded-xl p-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        ativa
          ? "border-2 border-primary bg-surface-container-low shadow-warm"
          : "border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low/60",
        cancelado && !ativa && "opacity-85",
      )}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={cn("text-headline-sm text-on-surface", naoLida && "font-extrabold")}>
            {order.code} • {order.customerName}
          </span>
          {cancelado && (
            <Badge tone="danger" size="sm">
              Cancelado
            </Badge>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {conversa.lastMessage && (
            <span className={cn("text-body-sm text-on-surface-variant", naoLida && "font-bold text-primary")}>
              {quandoNaLista(conversa.lastMessage.createdAt)}
            </span>
          )}
          <Contador valor={conversa.unreadCount} rotulo="não lidas" />
        </div>
      </div>

      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-label-md text-on-surface-variant">
          {nomeDaPessoa(conversa.asker, comCargos)} → {nomeDaPessoa(conversa.recipient, comCargos)}
        </span>
        {conversa.myRole === "asker" && (
          <Badge tone="neutral" size="sm">
            Você perguntou
          </Badge>
        )}
        {conversa.myRole === "recipient" && (
          <Badge tone="primary" size="sm">
            Para você
          </Badge>
        )}
        {conversa.myRole === null && (
          <Badge tone="neutral" size="sm" icon={<Eye size={12} />}>
            Somente leitura de supervisão
          </Badge>
        )}
      </div>

      {conversa.tags.length > 0 && (
        <ul aria-label="Tags" className="mb-2 flex flex-wrap gap-1.5">
          {conversa.tags.map((tag) => (
            <li key={tag}>
              <Badge tone="neutral" size="sm">
                {rotuloDaTag(tag)}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      {conversa.lastMessage && (
        <p className={cn("mb-2 line-clamp-1 text-body-md", naoLida ? "font-bold text-on-surface" : "text-on-surface-variant")}>
          {conversa.lastMessage.body}
        </p>
      )}

      <p
        className={cn(
          "flex items-center gap-1.5 text-label-md",
          cancelado ? "text-error" : entregaHoje ? "text-secondary" : "text-on-surface-variant",
        )}
      >
        {cancelado ? (
          <XCircle size={15} aria-hidden="true" />
        ) : entregaHoje ? (
          <Clock size={15} aria-hidden="true" />
        ) : (
          <CalendarDays size={15} aria-hidden="true" />
        )}
        {cancelado ? "Entrega cancelada" : entrega}
      </p>
    </Link>
  );
}
