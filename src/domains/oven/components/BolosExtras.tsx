import { Package, Plus } from "lucide-react";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { EmptyState } from "@/ui/components/EmptyState";
import { hora } from "../lib/forno";
import type { LayerTransition, QueueLayer } from "../types/oven";
import { AcoesDaCamada, type PermissoesDaFila } from "./AcoesDaCamada";
import { StatusDaCamada } from "./StatusDaCamada";

interface Props {
  extras: QueueLayer[];
  /** `layers.start_bake` e forno ativo hoje. */
  podeCriar: boolean;
  permissoes: PermissoesDaFila;
  movendo: number | undefined;
  onCriar: () => void;
  onFicha: (camada: QueueLayer) => void;
  onMover: (camada: QueueLayer, para: LayerTransition) => void;
}

/** Bolos extras (RN-34): seção própria, fora da ordem por entrega. */
export function BolosExtras({ extras, podeCriar, permissoes, movendo, onCriar, onFicha, onMover }: Props) {
  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant p-4">
        <div>
          <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
            <Package size={18} aria-hidden="true" className="text-secondary" />
            Bolos extras
          </h2>
          <p className="text-body-sm text-tertiary">
            Camadas assadas sem pedido, para pronta-entrega ou para vincular a pedidos depois.
          </p>
        </div>
        {podeCriar && (
          <Button variant="tonal" icon={<Plus size={16} />} onClick={onCriar}>
            Criar bolo extra
          </Button>
        )}
      </div>

      {extras.length === 0 ? (
        <EmptyState title="Nenhum bolo extra neste dia." />
      ) : (
        <ul className="divide-y divide-outline-variant/60">
          {extras.map((extra) => (
            <li key={extra.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md bg-surface-container px-2 py-1 text-label-md text-primary">
                  EXT-{extra.id}
                </span>
                <span className="text-body-md text-on-surface">
                  {extra.pan} • {extra.batter}
                </span>
                <StatusDaCamada status={extra.status} />
                {extra.status === "baking" && extra.bakingAt && (
                  <span className="text-body-sm text-tertiary">No forno desde {hora(extra.bakingAt)}</span>
                )}
                {extra.status === "baked" && extra.bakedAt && (
                  <span className="text-body-sm text-tertiary">Saiu às {hora(extra.bakedAt)}</span>
                )}
              </div>
              <AcoesDaCamada
                camada={extra}
                permissoes={permissoes}
                movendo={movendo}
                onFicha={onFicha}
                onMover={onMover}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
