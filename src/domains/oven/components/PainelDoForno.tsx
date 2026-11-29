import { Flame, Power, RotateCcw } from "lucide-react";
import { ApiError } from "@/services/http/errors";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { LoadingState } from "@/ui/components/LoadingState";
import { useConfirm } from "@/ui/confirm/useConfirm";
import { cn } from "@/ui/lib/cn";
import { toast } from "@/ui/toast/toast";
import { useOvenEvents, useToggleOven } from "../hooks/useOven";
import { hora, marcarReacendimentos, ROTULO_DO_ESTADO } from "../lib/forno";
import type { OvenEventInput, OvenStatus } from "../types/oven";

const ESTILO_DO_ESTADO: Record<OvenStatus["state"], string> = {
  not_lit: "border-outline-variant bg-surface-container-low",
  active: "border-oven-border bg-oven-surface",
  closed: "border-outline-variant bg-surface-variant/40",
};

interface Props {
  status: OvenStatus;
  /** `oven.toggle`: acender, encerrar e reacender. */
  podeAlternar: boolean;
}

/** Forno do dia (S-15, topo): estado, ações e o histórico de eventos de hoje. */
export function PainelDoForno({ status, podeAlternar }: Props) {
  const confirm = useConfirm();
  const alternar = useToggleOven();
  const { state, lastEvent } = status;

  async function enviar(input: OvenEventInput) {
    try {
      await alternar.mutateAsync(input);
      toast.success(input.status === "active" ? "Forno aceso." : "Forno encerrado por hoje.");
    } catch (erro) {
      if (erro instanceof ApiError && erro.apiCode?.startsWith("oven_already_")) {
        // Outra pessoa mudou o forno ao mesmo tempo: o painel já foi recarregado.
        toast.warning("O forno já tinha sido alterado por outra pessoa. Atualizamos o painel.");
      } else {
        toast.error(erro instanceof Error ? erro.message : "Não foi possível alterar o forno.");
      }
    }
  }

  async function encerrar() {
    const ok = await confirm({
      titulo: "Encerrar o forno do dia?",
      descricao:
        "O atendimento deixa de aceitar pedidos novos que precisem assar hoje, e nenhuma camada " +
        "pode entrar no forno. Reacender depois tem custo.",
      confirmar: "Encerrar forno",
      tom: "danger",
    });
    if (ok) await enviar({ status: "closed" });
  }

  async function reacender() {
    const ok = await confirm({
      titulo: "Reacender o forno?",
      descricao:
        "Reacender tem custo: gasta energia e o forno precisa pré-aquecer de novo. " +
        "Reacenda só se houver camadas que precisam assar hoje.",
      confirmar: "Reacender forno",
      tom: "primary",
    });
    if (ok) await enviar({ status: "active", confirm: true });
  }

  return (
    <Card className={cn("space-y-4 border", ESTILO_DO_ESTADO[state])}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-label-sm uppercase tracking-wider text-tertiary">Forno do dia</p>
          <h2 className="flex items-center gap-2 text-headline-md text-on-surface">
            <Flame
              size={22}
              aria-hidden="true"
              className={state === "active" ? "text-oven" : "text-outline"}
            />
            {ROTULO_DO_ESTADO[state]}
          </h2>
          {lastEvent && (
            <p className="text-body-sm text-tertiary">
              {lastEvent.status === "active" ? "Aceso" : "Encerrado"} às {hora(lastEvent.createdAt)}
              {lastEvent.userName && <> por {lastEvent.userName}</>}
            </p>
          )}
          {state === "active" && (
            <p className="text-body-sm text-oven-text">Encerrar fecha o forno até amanhã.</p>
          )}
        </div>

        {podeAlternar && (
          <div className="flex flex-wrap gap-2">
            {state === "not_lit" && (
              <>
                <Button
                  variant="caramel"
                  icon={<Flame size={16} />}
                  loading={alternar.isPending}
                  onClick={() => void enviar({ status: "active" })}
                >
                  Acender forno
                </Button>
                <Button variant="neutral" disabled={alternar.isPending} onClick={() => void encerrar()}>
                  Não acender hoje
                </Button>
              </>
            )}
            {state === "active" && (
              <Button
                variant="danger"
                icon={<Power size={16} />}
                loading={alternar.isPending}
                onClick={() => void encerrar()}
              >
                Encerrar forno
              </Button>
            )}
            {state === "closed" && (
              <Button
                variant="secondary"
                icon={<RotateCcw size={16} />}
                loading={alternar.isPending}
                onClick={() => void reacender()}
              >
                Reacender forno
              </Button>
            )}
          </div>
        )}
      </div>

      {state === "closed" && (
        <Alert tone="warning" title="Forno encerrado para hoje: novas fornadas bloqueadas.">
          Nenhuma camada pode entrar no forno e o atendimento não aceita pedidos novos para assar hoje.
          As camadas que ainda estão assando podem sair do forno normalmente.
        </Alert>
      )}

      <HistoricoDoDia data={status.date} />
    </Card>
  );
}

function HistoricoDoDia({ data }: { data: string }) {
  const eventos = useOvenEvents(data);
  const lista = marcarReacendimentos(eventos.data ?? []);

  return (
    <section aria-labelledby="historico-do-forno" className="space-y-2">
      <h3 id="historico-do-forno" className="text-label-lg text-on-surface">
        Histórico de hoje
      </h3>
      {eventos.isLoading && <LoadingState title="Carregando o histórico" />}
      {eventos.isError && (
        <Alert tone="danger" title="Não foi possível carregar o histórico do forno.">
          {eventos.error.message}
        </Alert>
      )}
      {eventos.isSuccess && lista.length === 0 && (
        <p className="text-body-sm text-tertiary">Nenhum evento hoje.</p>
      )}
      {lista.length > 0 && (
        <ol className="space-y-1.5">
          {lista.map((evento) => (
            <li key={evento.id} className="flex flex-wrap items-center gap-2 text-body-sm">
              <span className="w-12 font-bold text-on-surface">{hora(evento.createdAt)}</span>
              <Badge tone={evento.status === "active" ? "success" : "danger"} size="sm">
                {evento.status === "active" ? "Forno ativo" : "Forno encerrado"}
              </Badge>
              {evento.reacendido && (
                <Badge tone="warning" size="sm">
                  Reacendido
                </Badge>
              )}
              <span className="text-tertiary">{evento.userName ?? "—"}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
