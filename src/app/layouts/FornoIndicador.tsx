import { Flame } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { useOvenStatus } from "@/domains/oven/hooks/useOven";
import { ROTULO_DO_ESTADO } from "@/domains/oven/lib/forno";
import { Tooltip } from "@/ui/components/Tooltip";
import { cn } from "@/ui/lib/cn";

/** Recarrega o estado a cada minuto: o forno pode ser aceso ou encerrado por outra pessoa. */
const ATUALIZAR_A_CADA_MS = 60_000;

/**
 * Chama do forno no header: animada e laranja com o forno ativo; parada e cinza quando ele está
 * apagado (ainda não aceso ou encerrado). Só aparece para quem vê o forno (`oven.view`).
 */
export function FornoIndicador() {
  const { can } = useAuth();
  const verForno = can("oven.view");
  const forno = useOvenStatus(verForno, ATUALIZAR_A_CADA_MS);

  if (!verForno || !forno.data) return null;

  const ativo = forno.data.state === "active";
  const rotulo = ROTULO_DO_ESTADO[forno.data.state];
  const icone = (
    <Flame
      size={20}
      aria-hidden="true"
      className={cn(ativo ? "chama-animada text-oven fill-oven/25" : "text-outline")}
    />
  );
  const classe = "flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface-container";

  return (
    <Tooltip content={rotulo} side="bottom">
      {can("bake_list.index") ? (
        <Link to="/fila-do-forno" aria-label={rotulo} className={classe}>
          {icone}
        </Link>
      ) : (
        <span role="img" aria-label={rotulo} tabIndex={0} className={classe}>
          {icone}
        </span>
      )}
    </Tooltip>
  );
}
