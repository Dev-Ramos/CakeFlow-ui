import { TIPOS_DE_DECORACAO } from "../schemas/orderSchema";
import type { OrderEvent } from "../types/order";

export const nomeDaDecoracao = (valor: string) =>
  TIPOS_DE_DECORACAO.find((t) => t.value === valor)?.label ?? valor;

const ROTULO_DO_EVENTO: Record<string, string> = {
  created: "Pedido criado",
  updated: "Pedido alterado",
  status_changed: "Situação alterada",
  cancellation_requested: "Cancelamento solicitado",
  cancellation_approved: "Cancelamento aprovado",
  cancellation_denied: "Cancelamento negado",
  canceled: "Pedido cancelado",
  handed_over: "Entrega registrada",
  item_status_changed: "Bolo mudou de etapa",
  decoration_status_changed: "Decoração atualizada",
  bake_started: "Camada entrou no forno",
  bake_finished: "Camada saiu do forno",
};

interface DadosDoBolo {
  item_position?: number;
  title?: string;
  tier_level?: number;
  layer_index?: number;
  decoration_kind?: string;
  decoration_description?: string;
  automatic?: boolean;
}

/** "Bolo 2 · Naked cake", só com o que a API mandou. */
const nomeDoBolo = ({ item_position: posicao, title }: DadosDoBolo) =>
  [posicao !== undefined && `Bolo ${posicao}`, title].filter(Boolean).join(" · ");

/**
 * O texto do evento. Alguns dependem dos dados: entrega ou retirada, a camada (andar e número), a etapa do
 * bolo, a decoração. Sem os dados (evento antigo), cai no texto genérico do tipo.
 */
export function rotuloDoEvento(evento: OrderEvent): string {
  const dados = evento.data as DadosDoBolo & { fulfillment_type?: string };

  switch (evento.kind) {
    case "handed_over":
      return dados.fulfillment_type === "pickup" ? "Retirada registrada" : "Entrega registrada";

    case "bake_started":
    case "bake_finished": {
      const camada =
        dados.tier_level !== undefined && dados.layer_index !== undefined
          ? `andar ${dados.tier_level}, camada ${dados.layer_index}`
          : undefined;
      const acao = evento.kind === "bake_started" ? "entrou no forno" : "saiu do forno";
      if (!camada) return ROTULO_DO_EVENTO[evento.kind];
      const bolo = nomeDoBolo(dados);
      return `${bolo ? `${bolo}: ` : ""}${camada} ${acao}`;
    }

    case "item_status_changed": {
      const bolo = nomeDoBolo(dados);
      const etapa = bolo ? `${bolo} mudou de etapa` : ROTULO_DO_EVENTO.item_status_changed;
      return dados.automatic ? `${etapa} (automático)` : etapa;
    }

    case "decoration_status_changed": {
      const bolo = nomeDoBolo(dados);
      const tipo = dados.decoration_kind ? nomeDaDecoracao(dados.decoration_kind) : undefined;
      const decoracao = [tipo, dados.decoration_description].filter(Boolean).join(": ");
      const texto = decoracao ? `Decoração (${decoracao})` : "Decoração";
      const acao = evento.toStatus === "pending" ? "reaberta" : evento.toStatus === "done" ? "concluída" : "atualizada";
      return bolo ? `${bolo} · ${texto} ${acao}` : `${texto} ${acao}`;
    }

    default:
      return ROTULO_DO_EVENTO[evento.kind] ?? evento.kind;
  }
}
