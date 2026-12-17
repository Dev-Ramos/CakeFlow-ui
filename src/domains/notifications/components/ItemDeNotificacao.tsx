import { Link } from "react-router";
import { rotuloDaTag } from "@/domains/doubts/lib/doubts";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { cn } from "@/ui/lib/cn";
import { tempoRelativo } from "@/ui/lib/quando";
import { destinoDaNotificacao, tituloDaNotificacao } from "../lib/notificacoes";
import type { Notification } from "../types/notification";

interface Props {
  notificacao: Notification;
  onAbrir: (notificacao: Notification) => void;
}

/** Item do dropdown do sino: remetente, o que aconteceu, trecho da mensagem, tags e há quanto tempo. */
export function ItemDeNotificacao({ notificacao, onAbrir }: Props) {
  const naoLida = notificacao.readAt === null;

  return (
    <Link
      to={destinoDaNotificacao(notificacao)}
      onClick={() => onAbrir(notificacao)}
      className={cn(
        "flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface-container-low",
        "focus:outline-none focus-visible:bg-surface-container-low focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40",
      )}
    >
      <Avatar nome={notificacao.actor?.name ?? "?"} src={notificacao.actor?.imageUrl} decorativo className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className={cn("text-body-md leading-snug text-on-surface", naoLida && "font-bold")}>
            {tituloDaNotificacao(notificacao)}
          </p>
          {naoLida && (
            <span
              role="img"
              aria-label="Não lida"
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
            />
          )}
        </div>
        <p className="mt-0.5 truncate text-body-sm text-on-surface-variant">{notificacao.excerpt}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {notificacao.tags.map((tag) => (
            <Badge key={tag} tone="neutral" size="sm">
              {rotuloDaTag(tag)}
            </Badge>
          ))}
          <span className="ml-auto text-body-sm text-outline">{tempoRelativo(notificacao.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
