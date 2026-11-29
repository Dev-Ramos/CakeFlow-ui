import { CircleCheck, Flame, Receipt } from "lucide-react";
import { Button } from "@/ui/components/Button";
import type { LayerTransition, QueueLayer } from "../types/oven";

export interface PermissoesDaFila {
  /** `bake_list.read_sheet`. */
  verFicha: boolean;
  /** `layers.start_bake` e forno ativo hoje: a fila deixa de ser só leitura. */
  colocarNoForno: boolean;
  /** `layers.finish_bake` (vale com o forno em qualquer estado). */
  tirarDoForno: boolean;
}

interface Props {
  camada: QueueLayer;
  permissoes: PermissoesDaFila;
  /** Id da camada cuja transição está em andamento. */
  movendo: number | undefined;
  onFicha: (camada: QueueLayer) => void;
  onMover: (camada: QueueLayer, para: LayerTransition) => void;
}

export function AcoesDaCamada({ camada, permissoes, movendo, onFicha, onMover }: Props) {
  const ocupada = movendo === camada.id;
  const nome = camada.order ? `${camada.order.code}, camada ${camada.id}` : `extra ${camada.id}`;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {permissoes.verFicha && (
        <Button
          variant="neutral"
          size="sm"
          icon={<Receipt size={14} />}
          aria-label={`Ficha técnica (${nome})`}
          onClick={() => onFicha(camada)}
        >
          Ficha técnica
        </Button>
      )}
      {camada.status === "waiting_bake" && permissoes.colocarNoForno && (
        <Button
          variant="caramel"
          size="sm"
          icon={<Flame size={14} />}
          loading={ocupada}
          disabled={movendo !== undefined}
          aria-label={`Colocar no forno (${nome})`}
          onClick={() => onMover(camada, "baking")}
        >
          Colocar no forno
        </Button>
      )}
      {camada.status === "baking" && permissoes.tirarDoForno && (
        <Button
          size="sm"
          icon={<CircleCheck size={14} />}
          loading={ocupada}
          disabled={movendo !== undefined}
          aria-label={`Saiu do forno (${nome})`}
          onClick={() => onMover(camada, "baked")}
        >
          Saiu do forno
        </Button>
      )}
    </div>
  );
}
