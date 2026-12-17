import { nomeDoCargo } from "../lib/doubts";
import type { Message } from "../types/doubt";
import { cn } from "@/ui/lib/cn";

interface Props {
  mensagem: Message;
  /** Mensagem do próprio usuário: vai à direita, em fundo rosado. */
  minha: boolean;
}

/** Balão do chat: autor, cargo, hora e o texto (quebras de linha preservadas). */
export function MensagemDoChat({ mensagem, minha }: Props) {
  const cargo = mensagem.author ? nomeDoCargo(mensagem.author.roles) : "";

  return (
    <div className={cn("flex", minha ? "justify-end" : "justify-start")}>
      <article
        className={cn(
          "max-w-[78%] rounded-xl border border-outline-variant p-3.5 shadow-warm",
          minha ? "rounded-tr-sm bg-surface-container-low" : "rounded-tl-sm bg-surface-container-lowest",
        )}
      >
        <header className="mb-1 flex items-center justify-between gap-4">
          <p className="flex items-center gap-1.5">
            <span className={cn("text-label-md", minha ? "text-primary" : "text-on-surface")}>
              {mensagem.author?.name ?? "Usuário removido"}
            </span>
            {cargo && <span className="text-body-sm text-on-surface-variant">• {cargo}</span>}
          </p>
          <time dateTime={mensagem.createdAt} className="text-body-sm text-on-surface-variant">
            {mensagem.createdAt.slice(11, 16)}
          </time>
        </header>
        <p className="whitespace-pre-wrap break-words text-body-md leading-relaxed text-on-surface">{mensagem.body}</p>
      </article>
    </div>
  );
}
