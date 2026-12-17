import { api } from "@/services/http/api";
import { paraEvento } from "@/domains/orders/api/ordersApi";
import type { DecorationStatus, OrderEvent, OrderEventPayload } from "@/domains/orders/types/order";
import type {
  CakeStatus,
  CakeTransition,
  QueueCake,
  QueueCakePayload,
  QueueParams,
  QueueTier,
  QueueTierPayload,
} from "../types/pastry";

function paraAndar(p: QueueTierPayload): QueueTier {
  return {
    level: p.level,
    pan: p.pan,
    batter: p.batter,
    layersCount: p.layers_count,
    fillings: p.fillings,
    notes: p.notes ?? "",
    panDimensions: p.pan_dimensions
      ? { shape: p.pan_dimensions.shape, label: p.pan_dimensions.label, heightCm: p.pan_dimensions.height_cm }
      : null,
  };
}

function paraBolo(p: QueueCakePayload): QueueCake {
  return {
    id: p.id,
    status: p.status,
    listStatus: p.list_status,
    canceling: p.canceling,
    nextStatus: p.next_status,
    position: p.position,
    title: p.title,
    colors: p.colors ?? "",
    dedicationText: p.dedication_text ?? "",
    hasDecoration: p.has_decoration,
    decorations: (p.decorations ?? []).map((d) => ({
      id: d.id,
      kind: d.kind,
      description: d.description,
      dependsOnCake: d.depends_on_cake,
      status: d.status,
      doneAt: d.done_at ?? null,
      doneByName: d.done_by?.name ?? null,
      available: d.available ?? true,
    })),
    decorationDetails: p.decoration_details ?? "",
    allergiesNotes: p.allergies_notes ?? "",
    notes: p.notes ?? "",
    referenceImageUrl: p.reference_image_url,
    decorationImageUrls: p.decoration_image_urls ?? [],
    layers: p.layers,
    tiers: p.tiers.map(paraAndar),
    order: {
      id: p.order.id,
      code: p.order.code,
      customerName: p.order.customer_name,
      status: p.order.status,
      deliveryAt: p.order.delivery_at,
      late: p.order.late,
    },
  };
}

async function listar(caminho: string, { status, from, to }: QueueParams): Promise<QueueCake[]> {
  const { data } = await api.get<{ data: QueueCakePayload[] }>(caminho, {
    params: { status, from, to },
    // `indexes: false` manda `status[]=a&status[]=b`, como o Rails espera (`null` tira os colchetes).
    paramsSerializer: { indexes: false },
  });
  return data.data.map(paraBolo);
}

export const pastryApi = {
  /** Lista do confeiteiro (`decorate_list.index`). */
  confectionerQueue: (params: QueueParams) => listar("/decorate_queue", params),

  /** Lista de decoração: só bolos com decoração (`decoration_list.index`). */
  decorationQueue: (params: QueueParams) => listar("/decoration_queue", params),

  /** Linha do tempo do bolo (forno, glacê e decorações), com quem fez cada coisa. */
  itemEvents: async (itemId: number): Promise<OrderEvent[]> => {
    const { data } = await api.get<{ data: OrderEventPayload[] }>(`/order_items/${itemId}/events`);
    return data.data.map(paraEvento);
  },

  /** Conclui (`done`) ou reabre (`pending`) uma decoração (`items.update_decoration_status`). */
  setDecorationStatus: async (itemId: number, decorationId: number, status: DecorationStatus): Promise<QueueCake> => {
    const { data } = await api.patch<QueueCakePayload>(`/order_items/${itemId}/decorations/${decorationId}`, { status });
    return paraBolo(data);
  },

  /** `from` é o status que a tela mostrava: se o bolo já mudou, a API responde `409 stale_status`. */
  transition: async (id: number, to: CakeTransition, from: CakeStatus): Promise<QueueCake> => {
    const { data } = await api.post<QueueCakePayload>(`/order_items/${id}/transition`, { to, from });
    return paraBolo(data);
  },
};
