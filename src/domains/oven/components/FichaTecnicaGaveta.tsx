import type { ReactNode } from "react";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/Dialog";
import { LoadingState } from "@/ui/components/LoadingState";
import { buttonVariants } from "@/ui/design-system/variants";
import { cn } from "@/ui/lib/cn";
import { useCakeLayer } from "../hooks/useOven";
import type { QueueLayer } from "../types/oven";

function tituloDa(camada: QueueLayer): string {
  if (!camada.order) return `Ficha técnica • EXT-${camada.id}`;
  return ["Ficha técnica", camada.order.code, camada.tierLevel !== null && `Andar ${camada.tierLevel}`]
    .filter(Boolean)
    .join(" • ");
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-2 rounded-xl border border-outline-variant p-4">
      <h3 className="text-label-lg text-on-surface">{titulo}</h3>
      {children}
    </section>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-label-md text-tertiary">{rotulo}</dt>
      <dd className="text-body-lg font-bold text-on-surface">{children}</dd>
    </div>
  );
}

interface Props {
  camada: QueueLayer;
  onClose: () => void;
}

/** Gaveta somente leitura com a ficha técnica da camada (RN-16). */
export function FichaTecnicaGaveta({ camada, onClose }: Props) {
  const detalhe = useCakeLayer(camada.id);
  const d = detalhe.data;
  const observacoes = d ? [d.tierNotes, d.notes, d.technicalSheet?.notes ?? ""].filter(Boolean) : [];

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent
        className={cn(
          "space-y-4",
          "sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0 sm:h-full sm:max-h-none sm:max-w-md",
          "sm:translate-x-0 sm:translate-y-0 sm:rounded-none sm:border-y-0 sm:border-r-0",
        )}
      >
        <div className="space-y-1 pr-10">
          <Badge tone="info">Somente leitura</Badge>
          <DialogTitle className="text-headline-md">{tituloDa(camada)}</DialogTitle>
          <DialogDescription>
            {camada.pan} • {camada.batter}
          </DialogDescription>
        </div>

        {detalhe.isPending && <LoadingState title="Carregando a ficha técnica" />}
        {detalhe.isError && (
          <Alert tone="danger" title="Não foi possível carregar a ficha técnica.">
            {detalhe.error.message}
          </Alert>
        )}

        {d && (
          <>
            <Secao titulo="Forma e massa">
              <dl className="grid grid-cols-2 gap-3">
                <Dado rotulo="Forma">{d.panSpec}</Dado>
                <Dado rotulo="Massa">{d.batterType}</Dado>
                <Dado rotulo="Massa crua na forma">{d.production.batterQuantityG} g</Dado>
              </dl>
            </Secao>

            <Secao titulo="No forno">
              <dl className="grid grid-cols-2 gap-3">
                <Dado rotulo="Temperatura">{d.production.bakeTempC} °C</Dado>
                <Dado rotulo="Tempo">{d.production.bakeTimeMin} min</Dado>
              </dl>
            </Secao>

            <Secao titulo="Ingredientes">
              {d.technicalSheet === null ? (
                <Alert tone="warning">
                  A ficha técnica desta forma e massa não existe mais. Os valores acima foram gravados quando a
                  camada foi criada.
                </Alert>
              ) : d.technicalSheet.ingredients.length === 0 ? (
                <p className="text-body-sm text-tertiary">A ficha não lista ingredientes.</p>
              ) : (
                <ul className="divide-y divide-outline-variant/60">
                  {d.technicalSheet.ingredients.map((ingrediente) => (
                    <li key={ingrediente.id} className="flex justify-between py-1.5 text-body-md">
                      <span className="text-on-surface">{ingrediente.name}</span>
                      <span className="font-bold text-on-surface">
                        {Number(ingrediente.quantity).toLocaleString("pt-BR")} {ingrediente.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Secao>

            {observacoes.length > 0 && (
              <Secao titulo="Observações">
                {observacoes.map((texto) => (
                  <p key={texto} className="text-body-md text-on-surface-variant">
                    {texto}
                  </p>
                ))}
              </Secao>
            )}
          </>
        )}

        <DialogClose className={cn(buttonVariants({ variant: "neutral" }), "w-full")}>Fechar</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
