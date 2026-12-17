import { ExternalLink } from "lucide-react";
import { eventosParaTimeline } from "@/domains/orders/lib/eventosParaTimeline";
import { formatarData, formatarDataHora } from "@/domains/orders/lib/datas";
import { TIPOS_DE_DECORACAO } from "@/domains/orders/schemas/orderSchema";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { LinhaDoTempo } from "@/ui/components/LinhaDoTempo";
import { LoadingState } from "@/ui/components/LoadingState";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/Dialog";
import type { QueueCake } from "../types/pastry";
import { useItemEvents } from "../hooks/usePastry";
import { Dado } from "./Dado";

const nomeDaDecoracao = (valor: string) => TIPOS_DE_DECORACAO.find((t) => t.value === valor)?.label ?? valor;

/** Do forno à finalização do bolo, com o nome de quem fez cada etapa. Só carrega com o modal aberto. */
function LinhaDoTempoDoBolo({ itemId }: { itemId: number }) {
  const eventos = useItemEvents(itemId);
  return (
    <div>
      <h3 className="text-label-md text-tertiary">Linha do tempo</h3>
      <div className="mt-2">
        {eventos.isPending && <LoadingState title="Carregando a linha do tempo" />}
        {eventos.isError && (
          <Alert tone="danger" title="Não foi possível carregar a linha do tempo.">
            {eventos.error.message}
          </Alert>
        )}
        {eventos.data?.length === 0 && (
          <p className="text-body-md text-tertiary">
            Ainda sem movimentações. A linha do tempo começa quando a primeira camada entra no forno.
          </p>
        )}
        {eventos.data && eventos.data.length > 0 && <LinhaDoTempo itens={eventosParaTimeline(eventos.data)} />}
      </div>
    </div>
  );
}

interface Props {
  bolo: QueueCake;
  /** Hoje (`YYYY-MM-DD`): a entrega de outro dia aparece com a data. */
  hoje: string;
  onClose: () => void;
}

/** Tudo o que o confeiteiro precisa para fazer o bolo, com a foto de referência em tamanho grande. */
export function DetalhesDoBoloDialog({ bolo, hoje, onClose }: Props) {
  const { order } = bolo;
  const dia = order.deliveryAt.slice(0, 10);
  const entrega = `${dia === hoje ? "" : `${formatarData(dia)} `}${order.deliveryAt.slice(11, 16)}`;

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogTitle className="pr-10">{bolo.title}</DialogTitle>
        <DialogDescription>
          {order.code}, bolo {bolo.position} · {order.customerName} · entrega às {entrega}
        </DialogDescription>

        <div className="mt-4 space-y-5">
          {bolo.referenceImageUrl && (
            <figure className="space-y-1">
              <img
                src={bolo.referenceImageUrl}
                alt={`Referência de ${bolo.title}`}
                className="max-h-96 w-full rounded-lg border border-outline-variant bg-surface-container-low object-contain"
              />
              <figcaption>
                <a
                  href={bolo.referenceImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-body-sm text-primary underline-offset-2 hover:underline"
                >
                  Abrir imagem original
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </figcaption>
            </figure>
          )}

          {bolo.allergiesNotes && (
            <Alert tone="warning" title="Alergias">
              {bolo.allergiesNotes}
            </Alert>
          )}

          <dl className="grid gap-3 sm:grid-cols-2">
            <Dado rotulo="Cores">{bolo.colors}</Dado>
            <Dado rotulo="Dedicatória">{bolo.dedicationText && `“${bolo.dedicationText}”`}</Dado>
            <Dado rotulo="Detalhes da decoração">{bolo.decorationDetails}</Dado>
            <Dado rotulo="Observações">{bolo.notes}</Dado>
          </dl>

          {bolo.decorations.length > 0 && (
            <div>
              <h3 className="text-label-md text-tertiary">Decorações</h3>
              <ul className="mt-1 space-y-1.5">
                {bolo.decorations.map((decoracao) => (
                  <li key={decoracao.id} className="flex flex-wrap items-center gap-2 text-body-md text-on-surface">
                    <span className="text-label-lg">{nomeDaDecoracao(decoracao.kind)}</span>
                    <span>{decoracao.description}</span>
                    {decoracao.dependsOnCake && (
                      <Badge tone="info" size="sm">
                        Depende do bolo
                      </Badge>
                    )}
                    {decoracao.status === "done" && (
                      <Badge tone="success" size="sm">
                        Concluída
                      </Badge>
                    )}
                    {decoracao.status === "done" && decoracao.doneAt && (
                      <span className="text-body-sm text-tertiary">
                        {decoracao.doneByName ? `por ${decoracao.doneByName}, ` : ""}
                        {formatarDataHora(decoracao.doneAt)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-label-md text-tertiary">Andares</h3>
            <ol className="mt-1 space-y-1.5">
              {bolo.tiers.map((andar) => (
                <li key={andar.level} className="text-body-md text-on-surface">
                  <span className="text-label-lg">Andar {andar.level}</span> · {andar.pan} · {andar.batter} ·{" "}
                  {andar.layersCount} {andar.layersCount === 1 ? "camada" : "camadas"}
                  <span className="block text-body-sm text-tertiary">
                    Recheios: {andar.fillings.join(", ") || "—"}
                    {andar.panDimensions && (
                      <>
                        {" "}
                        · {andar.panDimensions.label}
                        {andar.panDimensions.heightCm !== null && `, ${andar.panDimensions.heightCm} cm de altura`}
                      </>
                    )}
                  </span>
                  {andar.notes && <span className="block text-body-sm text-on-surface-variant">{andar.notes}</span>}
                </li>
              ))}
            </ol>
          </div>

          {bolo.decorationImageUrls.length > 0 && (
            <div>
              <h3 className="text-label-md text-tertiary">Imagens da decoração</h3>
              <div className="mt-1 flex flex-wrap gap-2">
                {bolo.decorationImageUrls.map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className="block">
                    <img
                      src={url}
                      alt={`Decoração ${i + 1} de ${bolo.title}`}
                      className="h-28 w-28 rounded-lg border border-outline-variant object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          <LinhaDoTempoDoBolo itemId={bolo.id} />

          <p className="text-body-sm text-tertiary">
            {bolo.layers.baked}/{bolo.layers.total} {bolo.layers.total === 1 ? "camada assada" : "camadas assadas"}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
