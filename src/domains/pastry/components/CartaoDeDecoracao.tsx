import { useState } from "react";
import { Check, Eye, Lock } from "lucide-react";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { TIPOS_DE_DECORACAO } from "@/domains/orders/schemas/orderSchema";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { cn } from "@/ui/lib/cn";
import { PERMISSAO_DA_DECORACAO } from "../lib/pastry";
import type { QueueCake, QueueDecoration } from "../types/pastry";
import { BotaoDuvida } from "./BotaoDuvida";
import { CabecalhoDoBolo } from "./CabecalhoDoBolo";
import { Dado } from "./Dado";
import { DetalhesDoBoloDialog } from "./DetalhesDoBoloDialog";

const nomeDaDecoracao = (valor: string) => TIPOS_DE_DECORACAO.find((t) => t.value === valor)?.label ?? valor;

interface Props {
  bolo: QueueCake;
  /** Hoje (`YYYY-MM-DD`): a entrega de outro dia aparece com a data. */
  hoje: string;
  /** Chave (`bolo:decoração`) da conclusão em andamento. */
  concluindo: string | undefined;
  onConcluir: (bolo: QueueCake, decoracao: QueueDecoration) => void;
}

/**
 * Um bolo da tela de decoração: o que decorar (referência, detalhes, medidas das formas) e, em cada
 * decoração pendente, o botão "Concluir". A que depende do bolo fica desligada até o glacê ficar pronto.
 */
export function CartaoDeDecoracao({ bolo, hoje, concluindo, onConcluir }: Props) {
  const { can } = useAuth();
  const [detalhes, setDetalhes] = useState(false);
  const { order } = bolo;
  const podeConcluir = can(PERMISSAO_DA_DECORACAO) && !bolo.canceling;
  const medidas = bolo.tiers.filter((andar) => andar.panDimensions);
  const fotos = [bolo.referenceImageUrl, ...bolo.decorationImageUrls].filter((url): url is string => Boolean(url));

  return (
    <Card className={cn("space-y-4", order.late && "border-danger-border")}>
      <CabecalhoDoBolo bolo={bolo} hoje={hoje} />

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
            <Dado rotulo="Detalhes da decoração">{bolo.decorationDetails}</Dado>
            {medidas.length > 0 && (
              <Dado rotulo="Medidas">
                {medidas.map((andar) => (
                  <span key={andar.level} className="block">
                    Andar {andar.level}: {andar.panDimensions?.label}
                    {andar.panDimensions?.heightCm != null && `, ${andar.panDimensions.heightCm} cm de altura`}
                  </span>
                ))}
              </Dado>
            )}
          </dl>
        </div>

        {fotos.length > 0 && (
          <button
            type="button"
            aria-label={`Ampliar foto de ${bolo.title}`}
            onClick={() => setDetalhes(true)}
            className="flex shrink-0 gap-1.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={fotos[0]}
              alt={bolo.referenceImageUrl ? `Referência de ${bolo.title}` : `Decoração de ${bolo.title}`}
              className="h-24 w-24 rounded-lg border border-outline-variant object-cover"
            />
            {fotos.length > 1 && (
              <span className="flex h-24 w-12 items-center justify-center rounded-lg border border-outline-variant bg-surface-container text-label-md text-on-surface-variant">
                +{fotos.length - 1}
              </span>
            )}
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

      <div>
        <h3 className="text-label-md text-tertiary">Decorações pendentes</h3>
        <ul className="mt-1 space-y-2">
          {bolo.decorations.map((decoracao) => {
            const chave = `${bolo.id}:${decoracao.id}`;
            const nome = `${nomeDaDecoracao(decoracao.kind)}, ${order.code} bolo ${bolo.position}`;
            return (
              <li
                key={decoracao.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-outline-variant p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-body-md text-on-surface">
                    <span className="text-label-lg">{nomeDaDecoracao(decoracao.kind)}</span> · {decoracao.description}
                  </p>
                  {decoracao.dependsOnCake && (
                    <Badge tone="info" size="sm" className="mt-1">
                      Depende do bolo
                    </Badge>
                  )}
                </div>
                {!decoracao.available && <span className="text-body-sm text-oven-text">Aguardando glacê</span>}
                {podeConcluir && (
                  <Button
                    size="sm"
                    icon={decoracao.available ? <Check size={14} /> : <Lock size={14} />}
                    loading={concluindo === chave}
                    disabled={!decoracao.available || concluindo !== undefined}
                    aria-label={`Concluir (${nome})`}
                    onClick={() => onConcluir(bolo, decoracao)}
                  >
                    Concluir
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant pt-3">
        <BotaoDuvida pedido={order} />
        <Button
          variant="neutral"
          size="sm"
          icon={<Eye size={14} />}
          aria-label={`Ver detalhes (${order.code}, bolo ${bolo.position})`}
          onClick={() => setDetalhes(true)}
        >
          Ver detalhes
        </Button>
      </div>

      {detalhes && <DetalhesDoBoloDialog bolo={bolo} hoje={hoje} onClose={() => setDetalhes(false)} />}
    </Card>
  );
}
