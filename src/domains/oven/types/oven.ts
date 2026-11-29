/** Estado do forno do dia (o `status` do último evento; sem evento, `not_lit`). */
export type OvenState = "not_lit" | "active" | "closed";

/** Um evento grava só `active` (acender/reacender) ou `closed` (encerrar). */
export type OvenEventStatus = "active" | "closed";

export type LayerStatus = "waiting_bake" | "baking" | "baked";

/** Para onde a camada pode ir: um passo por vez, sem desfazer. */
export type LayerTransition = "baking" | "baked";

interface UserRefPayload {
  id: number;
  name: string;
}

export interface OvenEventPayload {
  id: number;
  status: OvenEventStatus;
  user: UserRefPayload | null;
  created_at: string;
}

export interface OvenStatusPayload {
  date: string;
  state: OvenState;
  last_event: OvenEventPayload | null;
}

export interface OvenEvent {
  id: number;
  status: OvenEventStatus;
  userName: string | null;
  createdAt: string;
}

export interface OvenStatus {
  /** Data de hoje no fuso do ateliê (`YYYY-MM-DD`), dita pela API. */
  date: string;
  state: OvenState;
  lastEvent: OvenEvent | null;
}

export interface OvenEventInput {
  status: OvenEventStatus;
  /** Obrigatório só para reacender (`active` depois de `closed`). */
  confirm?: boolean;
}

interface LayerOrderPayload {
  id: number;
  code: string;
  delivery_at: string;
}

export interface QueueLayerPayload {
  id: number;
  status: LayerStatus;
  layer_index: number;
  pan: string;
  batter: string;
  order: LayerOrderPayload | null;
  item_position: number | null;
  tier_level: number | null;
  baking_at: string | null;
  baked_at: string | null;
}

export interface QueueLayer {
  id: number;
  status: LayerStatus;
  layerIndex: number;
  pan: string;
  batter: string;
  /** `null` nos bolos extras. */
  order: { id: number; code: string; deliveryAt: string } | null;
  itemPosition: number | null;
  tierLevel: number | null;
  bakingAt: string | null;
  bakedAt: string | null;
}

export interface BakeQueuePayload {
  data: { queue: QueueLayerPayload[]; extras: QueueLayerPayload[] };
}

export interface BakeQueue {
  queue: QueueLayer[];
  extras: QueueLayer[];
}

export interface TransitionResultPayload extends QueueLayerPayload {
  order_status: string | null;
}

export interface TransitionResult extends QueueLayer {
  orderStatus: string | null;
}

export interface CakeLayerDetailPayload {
  id: number;
  status: LayerStatus;
  available: boolean;
  notes: string | null;
  tier_notes: string | null;
  pan_spec: { id: number; label: string };
  batter_type: { id: number; label: string };
  production: { batter_quantity_g: number; bake_temp_c: number; bake_time_min: number };
  technical_sheet: {
    id: number;
    batter_quantity_g: number;
    bake_temp_c: number;
    bake_time_min: number;
    notes: string | null;
    ingredients: { id: number; name: string; quantity: string; unit: string }[];
  } | null;
}

export interface CakeLayerDetail {
  id: number;
  status: LayerStatus;
  available: boolean;
  notes: string;
  tierNotes: string;
  panSpec: string;
  batterType: string;
  /** Snapshot gravado quando a camada foi criada: é o que vale para assar. */
  production: { batterQuantityG: number; bakeTempC: number; bakeTimeMin: number };
  /** Ficha atual (com ingredientes); `null` se não existe mais. */
  technicalSheet: {
    notes: string;
    ingredients: { id: number; name: string; quantity: string; unit: string }[];
  } | null;
}

export interface ExtraLayersInput {
  panSpecId: number;
  batterTypeId: number;
  quantity: number;
  notes: string;
}
