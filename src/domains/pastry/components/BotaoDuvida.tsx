import { CircleHelp } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { buttonVariants } from "@/ui/design-system/variants";
import { cn } from "@/ui/lib/cn";

/**
 * "Dúvida" dos cartões: leva à tela de Dúvidas com o modal aberto e o pedido já escolhido. A dúvida é do
 * pedido (não do bolo), então quem pergunta cita o bolo no texto. Só aparece com `questions.create`.
 */
export function BotaoDuvida({ pedido }: { pedido: { id: number; code: string } }) {
  const { can } = useAuth();
  if (!can("questions.create")) return null;

  const consulta = new URLSearchParams({ nova: "1", pedido: String(pedido.id), codigo: pedido.code });
  return (
    <Link
      to={`/duvidas?${consulta}`}
      aria-label={`Fazer uma dúvida sobre ${pedido.code}`}
      className={cn(buttonVariants({ variant: "neutral", size: "sm" }))}
    >
      <CircleHelp size={14} aria-hidden="true" />
      Dúvida
    </Link>
  );
}
