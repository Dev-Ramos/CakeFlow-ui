import { useState } from "react";
import { ArrowRight, Eye, Lock } from "lucide-react";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { cn } from "@/ui/lib/cn";
import { camadasPendentes, PERMISSAO_DA_TRANSICAO, progressoDasDecoracoes, rotuloDaAcao } from "../lib/pastry";
import type { CakeTransition, QueueCake } from "../types/pastry";
import { BotaoDuvida } from "./BotaoDuvida";
import { CabecalhoDoBolo } from "./CabecalhoDoBolo";
import { Dado } from "./Dado";
import { DetalhesDoBoloDialog } from "./DetalhesDoBoloDialog";

/** Sem repetir: o mesmo recheio ou forma em vários andares aparece uma vez. */
const unicos = (valores: string[]) => [...new Set(valores.filter(Boolean))];

interface Props {
  bolo: QueueCake;
  /** Hoje (`YYYY-MM-DD`): a entrega de outro dia aparece com a data. */
  hoje: string;
  /** Id do bolo cuja transição está em andamento. */
  movendo: number | undefined;
  onAvancar: (bolo: QueueCake, para: CakeTransition) => void;
}

/**
 * Um bolo da lista do confeiteiro ou da decoração, em resumo: entrega, cores, recheios, formato e
 * o botão de avanço. O resto (andares, decoração, observações, foto grande) abre em "Ver detalhes".
 */
export function CartaoDoBolo({ bolo, hoje, movendo, onAvancar }: Props) {
  const { can } = useAuth();
  const [detalhes, setDetalhes] = useState(false);
  const { order, nextStatus } = bolo;
  const nome = `${order.code}, bolo ${bolo.position}`;
  const ocupado = movendo === bolo.id;

  const podeAvancar = nextStatus !== null && can(PERMISSAO_DA_TRANSICAO);
  const esperaForno = nextStatus === "filled" && camadasPendentes(bolo);
  // Glaçado, mas ainda com decoração por fazer: o bolo só fica finalizado quando a designer terminar.
  const { feitas, total } = progressoDasDecoracoes(bolo);
  const aguardaDecoracoes = bolo.status === "iced" && feitas < total;

  const recheios = unicos(bolo.tiers.flatMap((andar) => andar.fillings));
  const formatos = unicos(bolo.tiers.map((andar) => andar.pan));

  return (
    <Card className={cn("space-y-4", order.late && "border-danger-border")}>
      <CabecalhoDoBolo bolo={bolo} hoje={hoje}>
        {aguardaDecoracoes && (
          <Badge tone="info" aria-label={`Decorações ${feitas} de ${total}`}>
            Decorações {feitas}/{total}
          </Badge>
        )}
      </CabecalhoDoBolo>

      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1">
            <h2 className="text-headline-sm text-on-surface">{bolo.title}</h2>
            <p className="text-body-sm text-tertiary">
              Bolo {bolo.position} do pedido · {bolo.tiers.length} {bolo.tiers.length === 1 ? "andar" : "andares"}
            </p>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <Dado rotulo="Cores">{bolo.colors}</Dado>
            <Dado rotulo="Formato">{formatos.join(", ")}</Dado>
          </dl>

          <div>
            <h3 className="text-label-md text-tertiary">Recheios</h3>
            {recheios.length > 0 ? (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {recheios.map((recheio) => (
                  <li key={recheio}>
                    <Badge tone="primary">{recheio}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-md text-tertiary">—</p>
            )}
          </div>
        </div>

        {bolo.referenceImageUrl && (
          <button
            type="button"
            aria-label={`Ampliar foto de ${bolo.title}`}
            onClick={() => setDetalhes(true)}
            className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={bolo.referenceImageUrl}
              alt={`Referência de ${bolo.title}`}
              className="h-24 w-24 rounded-lg border border-outline-variant object-cover"
            />
          </button>
        )}
      </div>

      {bolo.allergiesNotes && (
        <Alert tone="warning" title="Alergias">
          {bolo.allergiesNotes}
        </Alert>
      )}

      {bolo.canceling && (
        <Alert tone="warning" title="Cancelamento em andamento.">
          Produção pausada: a administração ainda vai decidir sobre o pedido.
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant pt-3">
        <p className="mr-auto text-body-sm text-tertiary">
          {bolo.layers.baked}/{bolo.layers.total} {bolo.layers.total === 1 ? "camada assada" : "camadas assadas"}
          {esperaForno && podeAvancar && <span className="ml-2 text-oven-text">Aguardando as camadas assarem.</span>}
        </p>
        <BotaoDuvida pedido={order} />
        <Button
          variant="neutral"
          size="sm"
          icon={<Eye size={14} />}
          aria-label={`Ver detalhes (${nome})`}
          onClick={() => setDetalhes(true)}
        >
          Ver detalhes
        </Button>
        {podeAvancar && nextStatus && (
          <Button
            size="sm"
            icon={esperaForno ? <Lock size={14} /> : <ArrowRight size={14} />}
            loading={ocupado}
            disabled={esperaForno || movendo !== undefined}
            aria-label={`${rotuloDaAcao(nextStatus)} (${nome})`}
            onClick={() => onAvancar(bolo, nextStatus)}
          >
            {rotuloDaAcao(nextStatus)}
          </Button>
        )}
      </div>

      {detalhes && <DetalhesDoBoloDialog bolo={bolo} hoje={hoje} onClose={() => setDetalhes(false)} />}
    </Card>
  );
}
