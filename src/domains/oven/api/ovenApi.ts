import { api } from "@/services/http/api";
import type {
  BakeQueue,
  BakeQueuePayload,
  CakeLayerDetail,
  CakeLayerDetailPayload,
  ExtraLayersInput,
  LayerStatus,
  LayerTransition,
  OvenEvent,
  OvenEventInput,
  OvenEventPayload,
  OvenStatus,
  OvenStatusPayload,
  QueueLayer,
  QueueLayerPayload,
  TransitionResult,
  TransitionResultPayload,
} from "../types/oven";

function paraEvento(p: OvenEventPayload): OvenEvent {
  return { id: p.id, status: p.status, userName: p.user?.name ?? null, createdAt: p.created_at };
}

function paraStatus(p: OvenStatusPayload): OvenStatus {
  return { date: p.date, state: p.state, lastEvent: p.last_event ? paraEvento(p.last_event) : null };
}

function paraCamada(p: QueueLayerPayload): QueueLayer {
  return {
    id: p.id,
    status: p.status,
    layerIndex: p.layer_index,
    pan: p.pan,
    batter: p.batter,
    order: p.order ? { id: p.order.id, code: p.order.code, deliveryAt: p.order.delivery_at } : null,
    itemPosition: p.item_position,
    tierLevel: p.tier_level,
    bakingAt: p.baking_at,
    bakedAt: p.baked_at,
  };
}

function paraDetalhe(p: CakeLayerDetailPayload): CakeLayerDetail {
  return {
    id: p.id,
    status: p.status,
    available: p.available,
    notes: p.notes ?? "",
    tierNotes: p.tier_notes ?? "",
    panSpec: p.pan_spec.label,
    batterType: p.batter_type.label,
    production: {
      batterQuantityG: p.production.batter_quantity_g,
      bakeTempC: p.production.bake_temp_c,
      bakeTimeMin: p.production.bake_time_min,
    },
    technicalSheet: p.technical_sheet
      ? { notes: p.technical_sheet.notes ?? "", ingredients: p.technical_sheet.ingredients }
      : null,
  };
}

export const ovenApi = {
  status: async (): Promise<OvenStatus> => {
    const { data } = await api.get<OvenStatusPayload>("/oven_status");
    return paraStatus(data);
  },

  /** Eventos do dia, do mais antigo para o mais novo. */
  events: async (date: string): Promise<OvenEvent[]> => {
    const { data } = await api.get<{ data: OvenEventPayload[] }>("/oven_events", { params: { date } });
    return data.data.map(paraEvento);
  },

  /** Acender, encerrar ou reacender (este com `confirm: true`). Devolve o novo estado. */
  toggle: async ({ status, confirm }: OvenEventInput): Promise<OvenStatus> => {
    const { data } = await api.post<OvenStatusPayload>("/oven_events", {
      status,
      ...(confirm ? { confirm: true } : {}),
    });
    return paraStatus(data);
  },

  queue: async (date: string): Promise<BakeQueue> => {
    const { data } = await api.get<BakeQueuePayload>("/bake_queue", { params: { date } });
    return { queue: data.data.queue.map(paraCamada), extras: data.data.extras.map(paraCamada) };
  },

  layer: async (id: number): Promise<CakeLayerDetail> => {
    const { data } = await api.get<CakeLayerDetailPayload>(`/cake_layers/${id}`);
    return paraDetalhe(data);
  },

  /** `from` é o status que a tela mostrava: se a camada já mudou, a API responde `409 stale_status`. */
  transition: async (id: number, to: LayerTransition, from: LayerStatus): Promise<TransitionResult> => {
    const { data } = await api.post<TransitionResultPayload>(`/cake_layers/${id}/transition`, { to, from });
    return { ...paraCamada(data), orderStatus: data.order_status };
  },

  createExtras: async (input: ExtraLayersInput): Promise<QueueLayer[]> => {
    const { data } = await api.post<{ data: QueueLayerPayload[] }>("/cake_layers", {
      cake_layer: {
        pan_spec_id: input.panSpecId,
        batter_type_id: input.batterTypeId,
        quantity: input.quantity,
        notes: input.notes.trim() || undefined,
      },
    });
    return data.data.map(paraCamada);
  },
};
