import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { formatarData } from "@/domains/orders/lib/datas";
import { ApiError } from "@/services/http/errors";
import { Alert } from "@/ui/components/Alert";
import { Button } from "@/ui/components/Button";
import { LoadingState } from "@/ui/components/LoadingState";
import { PageHeader } from "@/ui/components/PageHeader";
import { PageShell } from "@/ui/components/PageShell";
import { toast } from "@/ui/toast/toast";
import type { PermissoesDaFila } from "../components/AcoesDaCamada";
import { BolosExtras } from "../components/BolosExtras";
import { CriarExtrasDialog } from "../components/CriarExtrasDialog";
import { FichaTecnicaGaveta } from "../components/FichaTecnicaGaveta";
import { FilaDeCamadas } from "../components/FilaDeCamadas";
import { PainelDoForno } from "../components/PainelDoForno";
import { useBakeQueue, useLayerTransition, useOvenStatus } from "../hooks/useOven";
import { somarDias } from "../lib/forno";
import type { LayerTransition, QueueLayer } from "../types/oven";

/** Hoje no fuso do ateliê, para quem não pode ler o forno (sem `oven.view`). */
function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Fila do Forno (S-15): forno do dia, fila de camadas e bolos extras. */
export function FilaDoFornoPage() {
  const { can } = useAuth();
  const verForno = can("oven.view");
  const forno = useOvenStatus(verForno);
  const hoje = verForno ? forno.data?.date : hojeEmSaoPaulo();
  const [deslocamento, setDeslocamento] = useState(0);
  const dia = hoje === undefined ? undefined : somarDias(hoje, deslocamento);
  const ehHoje = deslocamento === 0;

  const fila = useBakeQueue(dia);
  const mover = useLayerTransition();
  const [ficha, setFicha] = useState<QueueLayer>();
  const [criandoExtra, setCriandoExtra] = useState(false);

  // RN-13: a fila só aceita colocar no forno com o forno ativo hoje.
  const fornoAtivo = ehHoje && forno.data?.state === "active";
  const permissoes: PermissoesDaFila = {
    verFicha: can("bake_list.read_sheet"),
    colocarNoForno: fornoAtivo && can("layers.start_bake"),
    // Tirar do forno vale com o forno em qualquer estado (RN-28): a massa não pode ficar presa.
    tirarDoForno: can("layers.finish_bake"),
  };
  const movendo = mover.isPending ? mover.variables.id : undefined;

  async function moverCamada(camada: QueueLayer, para: LayerTransition) {
    try {
      await mover.mutateAsync({ id: camada.id, to: para, from: camada.status });
      toast.success(para === "baking" ? "Camada no forno." : "Camada saiu do forno.");
    } catch (erro) {
      if (erro instanceof ApiError && erro.apiCode === "stale_status") {
        // A fila é recarregada ao fim da mutação (onSettled).
        toast.warning("Essa camada já tinha mudado. Recarregamos a fila.");
      } else {
        toast.error(erro instanceof Error ? erro.message : "Não foi possível mover a camada.");
      }
    }
  }

  return (
    <PageShell>
      <PageHeader
        title="Fila do Forno"
        description="Camadas para assar por ordem de entrega e o forno do dia."
        actions={
          dia && (
            <div className="flex items-center gap-1" role="group" aria-label="Dia da fila">
              <Button
                variant="neutral"
                size="icon"
                aria-label="Dia anterior"
                onClick={() => setDeslocamento((d) => d - 1)}
              >
                <ChevronLeft size={18} />
              </Button>
              <span className="min-w-36 text-center text-label-lg text-on-surface" aria-live="polite">
                {ehHoje ? `Hoje, ${formatarData(dia)}` : formatarData(dia)}
              </span>
              <Button
                variant="neutral"
                size="icon"
                aria-label="Próximo dia"
                onClick={() => setDeslocamento((d) => d + 1)}
              >
                <ChevronRight size={18} />
              </Button>
              {!ehHoje && (
                <Button variant="ghost" size="sm" onClick={() => setDeslocamento(0)}>
                  Voltar para hoje
                </Button>
              )}
            </div>
          )
        }
      />

      {verForno && forno.isPending && <LoadingState title="Carregando o forno" />}
      {verForno && forno.isError && (
        <Alert tone="danger" title="Não foi possível carregar o forno.">
          {forno.error.message}
        </Alert>
      )}
      {forno.data && <PainelDoForno status={forno.data} podeAlternar={can("oven.toggle")} />}

      {!fornoAtivo && can("layers.start_bake") && (
        <Alert tone="info" title="Fila somente leitura.">
          {ehHoje || (deslocamento >= 1 && deslocamento <= 2)
            ? "As camadas só entram no forno com o forno ativo hoje."
            : "Só a fila de hoje aceita colocar camadas no forno."}
        </Alert>
      )}

      {fila.isPending && dia && <LoadingState title="Carregando a fila" />}
      {fila.isError && (
        <Alert tone="danger" title="Não foi possível carregar a fila do forno.">
          {fila.error.message}
        </Alert>
      )}
      {fila.data && (
        <>
          <FilaDeCamadas
            camadas={fila.data.queue}
            hoje={hoje}
            permissoes={permissoes}
            movendo={movendo}
            onFicha={setFicha}
            onMover={(c, para) => void moverCamada(c, para)}
          />
          <BolosExtras
            extras={fila.data.extras}
            podeCriar={permissoes.colocarNoForno}
            permissoes={permissoes}
            movendo={movendo}
            onCriar={() => setCriandoExtra(true)}
            onFicha={setFicha}
            onMover={(c, para) => void moverCamada(c, para)}
          />
        </>
      )}

      {ficha && <FichaTecnicaGaveta camada={ficha} onClose={() => setFicha(undefined)} />}
      {criandoExtra && <CriarExtrasDialog onClose={() => setCriandoExtra(false)} />}
    </PageShell>
  );
}
