import type { ReactNode } from "react";
import { statusInfo } from "@/domains/orders/lib/status";
import { Badge } from "@/ui/components/Badge";
import { entregaDoBolo } from "../lib/pastry";
import type { QueueCake } from "../types/pastry";

interface Props {
  bolo: QueueCake;
  /** Hoje (`YYYY-MM-DD`): a entrega de outro dia aparece com a data. */
  hoje: string;
  /** Selos extras ao lado da etapa (ex.: progresso das decorações). */
  children?: ReactNode;
}

/** Linha de cima do cartão: atrasado, entrega, pedido, cliente e a etapa do bolo. */
export function CabecalhoDoBolo({ bolo, hoje, children }: Props) {
  const { order } = bolo;
  const status = statusInfo(bolo.status);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 text-body-md">
        {order.late && (
          <Badge tone="danger" dot>
            Atrasado
          </Badge>
        )}
        <span className="text-label-lg text-on-surface">Entrega às {entregaDoBolo(bolo, hoje)}</span>
        <span className="text-tertiary" aria-hidden="true">
          ·
        </span>
        <span className="text-on-surface">{order.code}</span>
        <span className="text-tertiary">{order.customerName}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Badge tone={status.tom} dot>
          {status.rotulo}
        </Badge>
      </div>
    </div>
  );
}
