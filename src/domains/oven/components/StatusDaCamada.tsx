import { statusInfo } from "@/domains/orders/lib/status";
import { Badge } from "@/ui/components/Badge";
import type { LayerStatus } from "../types/oven";

/** Cores de produção do design system (`bg-status-*`), por status da camada. */
const CORES: Record<LayerStatus, string> = {
  waiting_bake: "bg-status-aguardando-forno text-status-aguardando-forno-fg border-status-aguardando-forno-bd",
  baking: "bg-status-assando text-status-assando-fg border-status-assando-bd",
  baked: "bg-status-assado text-status-assado-fg border-status-assado-bd",
};

export function StatusDaCamada({ status }: { status: LayerStatus }) {
  return (
    <Badge dot pulse={status === "baking"} className={CORES[status]}>
      {statusInfo(status).rotulo}
    </Badge>
  );
}
