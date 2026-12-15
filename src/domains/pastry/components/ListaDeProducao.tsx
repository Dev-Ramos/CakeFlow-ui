import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { hojeEmSaoPaulo } from "@/domains/orders/lib/datas";
import { ApiError } from "@/services/http/errors";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { EmptyState } from "@/ui/components/EmptyState";
import { LoadingState } from "@/ui/components/LoadingState";
import { PageHeader } from "@/ui/components/PageHeader";
import { PageShell } from "@/ui/components/PageShell";
import { toast } from "@/ui/toast/toast";
import { useCakeTransition, useDecorationStatus } from "../hooks/usePastry";
import {
  casaComEtapa,
  ETAPAS,
  ETAPAS_INICIAIS,
  intervaloDoPeriodo,
  resumir,
  type PeriodoPredefinido,
  type Variante,
} from "../lib/pastry";
import type { CakeStatus, CakeTransition, QueueCake, QueueDecoration, QueueParams } from "../types/pastry";
import { CartaoDeDecoracao } from "./CartaoDeDecoracao";
import { CartaoDoBolo } from "./CartaoDoBolo";
import { FiltrosDaLista } from "./FiltrosDaLista";

interface Props {
  variante: Variante;
  titulo: string;
  descricao: string;
  /** Hook da fila (`useConfectionerQueue` ou `useDecorationQueue`). */
  useFila: (params: QueueParams) => UseQueryResult<QueueCake[]>;
}

/**
 * Lista de bolos da confeitaria ou da decoração: período de entrega, etapas e o botão de avanço.
 * A API recebe todos os status e o filtro de etapas é feito aqui, para cada chip mostrar a sua
 * contagem; a lista não tem paginação.
 */
export function ListaDeProducao({ variante, titulo, descricao, useFila }: Props) {
  const hoje = hojeEmSaoPaulo();
  const [periodo, setPeriodo] = useState<PeriodoPredefinido>("hoje");
  const [personalizado, setPersonalizado] = useState({ from: hoje, to: hoje });
  const [etapas, setEtapas] = useState<Set<CakeStatus>>(() => new Set(ETAPAS_INICIAIS[variante]));
  const { from, to } = intervaloDoPeriodo(periodo, hoje, personalizado);

  const fila = useFila({ status: ETAPAS, from, to });
  const mover = useCakeTransition();
  const movendo = mover.isPending ? mover.variables.id : undefined;
  const decorar = useDecorationStatus();
  const concluindo = decorar.isPending ? `${decorar.variables.itemId}:${decorar.variables.decorationId}` : undefined;

  // Sem nenhuma etapa marcada, mostra todos.
  const visiveis = (fila.data ?? []).filter(
    (bolo) => etapas.size === 0 || [...etapas].some((etapa) => casaComEtapa(bolo, etapa)),
  );
  const resumo = resumir(visiveis);

  function alternarEtapa(etapa: CakeStatus) {
    setEtapas((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(etapa)) novo.add(etapa);
      return novo;
    });
  }

  async function avancar(bolo: QueueCake, para: CakeTransition) {
    try {
      await mover.mutateAsync({ id: bolo.id, to: para, from: bolo.status });
      toast.success(`${bolo.order.code}, bolo ${bolo.position}: etapa concluída.`);
    } catch (erro) {
      // A lista é recarregada ao fim da mutação (onSettled).
      if (erro instanceof ApiError && erro.apiCode === "stale_status") {
        toast.warning("Esse bolo já tinha mudado. Recarregamos a lista.");
      } else {
        toast.error(erro instanceof Error ? erro.message : "Não foi possível avançar o bolo.");
      }
    }
  }

  async function concluir(bolo: QueueCake, decoracao: QueueDecoration) {
    try {
      await decorar.mutateAsync({ itemId: bolo.id, decorationId: decoracao.id, status: "done" });
      toast.success(`${bolo.order.code}, bolo ${bolo.position}: decoração concluída.`);
    } catch (erro) {
      // A lista é recarregada ao fim da mutação (onSettled).
      const codigo = erro instanceof ApiError ? erro.apiCode : undefined;
      if (codigo === "cake_not_iced") {
        toast.warning("Essa decoração só pode ser concluída depois que o glacê estiver pronto.");
      } else if (codigo === "order_cancelation_in_progress") {
        toast.warning("O pedido está com cancelamento em andamento.");
      } else if (codigo === "cake_decorated" || codigo === "order_canceled") {
        toast.warning("Esse bolo já não aceita mais mudanças. Recarregamos a lista.");
      } else {
        toast.error(erro instanceof Error ? erro.message : "Não foi possível concluir a decoração.");
      }
    }
  }

  return (
    <PageShell>
      <PageHeader
        title={titulo}
        description={descricao}
        actions={
          <>
            {resumo.atrasados > 0 && <Badge tone="danger">{resumo.atrasados} atrasado(s)</Badge>}
            {resumo.fornoPendente > 0 && <Badge tone="warning">{resumo.fornoPendente} com forno pendente</Badge>}
            {resumo.noPrazo > 0 && <Badge tone="success">{resumo.noPrazo} no prazo</Badge>}
          </>
        }
      />

      <FiltrosDaLista
        periodo={periodo}
        onPeriodo={setPeriodo}
        personalizado={personalizado}
        onPersonalizado={setPersonalizado}
        etapas={etapas}
        onEtapa={alternarEtapa}
        bolos={fila.data ?? []}
      />

      {fila.isPending && <LoadingState title="Carregando os bolos" />}
      {fila.isError && (
        <Alert tone="danger" title="Não foi possível carregar os bolos.">
          {fila.error.message}
        </Alert>
      )}
      {fila.data && visiveis.length === 0 && (
        <EmptyState
          title="Nenhum bolo neste filtro."
          description="Mude o período ou as etapas. Bolos atrasados aparecem sempre, mesmo fora do período."
        />
      )}
      {fila.data && visiveis.length > 0 && (
        <p className="text-body-md text-tertiary" aria-live="polite">
          {visiveis.length} {visiveis.length === 1 ? "bolo" : "bolos"}, por horário de entrega.
        </p>
      )}
      <div className="space-y-4">
        {visiveis.map((bolo) =>
          variante === "decoracao" ? (
            <CartaoDeDecoracao
              key={bolo.id}
              bolo={bolo}
              hoje={hoje}
              concluindo={concluindo}
              onConcluir={(b, d) => void concluir(b, d)}
            />
          ) : (
            <CartaoDoBolo
              key={bolo.id}
              bolo={bolo}
              hoje={hoje}
              movendo={movendo}
              onAvancar={(b, para) => void avancar(b, para)}
            />
          ),
        )}
      </div>
    </PageShell>
  );
}
