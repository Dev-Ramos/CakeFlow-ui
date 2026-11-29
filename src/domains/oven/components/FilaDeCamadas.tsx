import { useState } from "react";
import { Flame } from "lucide-react";
import { Link } from "react-router";
import { formatarData } from "@/domains/orders/lib/datas";
import { Card } from "@/ui/components/Card";
import { Chip } from "@/ui/components/Chip";
import { EmptyState } from "@/ui/components/EmptyState";
import { hora, posicaoDaCamada } from "../lib/forno";
import type { LayerStatus, LayerTransition, QueueLayer } from "../types/oven";
import { AcoesDaCamada, type PermissoesDaFila } from "./AcoesDaCamada";
import { StatusDaCamada } from "./StatusDaCamada";

type Filtro = "todas" | LayerStatus;

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "baking", rotulo: "Assando" },
  { valor: "waiting_bake", rotulo: "Aguardando" },
];

interface Props {
  camadas: QueueLayer[];
  hoje: string | undefined;
  permissoes: PermissoesDaFila;
  movendo: number | undefined;
  onFicha: (camada: QueueLayer) => void;
  onMover: (camada: QueueLayer, para: LayerTransition) => void;
}

/** Fila de camadas por horário de entrega (a ordem vem da API, RN-12). */
export function FilaDeCamadas({ camadas, hoje, permissoes, movendo, onFicha, onMover }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const contar = (f: Filtro) => (f === "todas" ? camadas.length : camadas.filter((c) => c.status === f).length);
  const visiveis = filtro === "todas" ? camadas : camadas.filter((c) => c.status === filtro);

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant p-4">
        <div>
          <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
            <Flame size={18} aria-hidden="true" className="text-oven" />
            Fila de camadas
          </h2>
          <p className="text-body-sm text-tertiary">Ordenadas pelo horário de entrega do pedido.</p>
        </div>
        <div role="group" aria-label="Filtrar a fila" className="flex flex-wrap gap-1.5">
          {FILTROS.map((f) => (
            <Chip key={f.valor} selected={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
              {f.rotulo} ({contar(f.valor)})
            </Chip>
          ))}
        </div>
      </div>

      {visiveis.length === 0 ? (
        <EmptyState
          title={camadas.length === 0 ? "Nenhuma camada para assar neste dia." : "Nenhuma camada neste filtro."}
          description={camadas.length === 0 ? "As camadas assadas saem da fila." : undefined}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-md">
            <thead>
              <tr className="border-b border-outline-variant bg-background text-label-md uppercase tracking-wider text-outline">
                <th scope="col" className="px-4 py-3">Entrega e pedido</th>
                <th scope="col" className="px-4 py-3">Camada</th>
                <th scope="col" className="px-4 py-3">Forma e massa</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {visiveis.map((camada) => (
                <tr key={camada.id} className="hover:bg-row-hover">
                  <td className="px-4 py-3">
                    {camada.order && (
                      <>
                        <span className="block text-headline-sm text-on-surface">
                          {hora(camada.order.deliveryAt)}
                        </span>
                        <span className="block text-body-sm text-tertiary">
                          {camada.order.deliveryAt.slice(0, 10) === hoje
                            ? "Hoje"
                            : formatarData(camada.order.deliveryAt)}
                          {" · "}
                          <Link to={`/pedidos/${camada.order.id}`} className="font-bold text-primary underline">
                            {camada.order.code}
                          </Link>
                        </span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 text-on-surface">{posicaoDaCamada(camada)}</td>
                  <td className="px-4 py-3">
                    <span className="block text-on-surface">{camada.pan}</span>
                    <span className="block text-body-sm text-tertiary">{camada.batter}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusDaCamada status={camada.status} />
                    {camada.bakingAt && (
                      <span className="mt-1 block text-body-sm text-tertiary">
                        No forno desde {hora(camada.bakingAt)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <AcoesDaCamada
                      camada={camada}
                      permissoes={permissoes}
                      movendo={movendo}
                      onFicha={onFicha}
                      onMover={onMover}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
