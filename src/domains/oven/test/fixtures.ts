import type {
  CakeLayerDetailPayload,
  OvenEventPayload,
  OvenState,
  OvenStatusPayload,
  QueueLayerPayload,
} from "../types/oven";

export const HOJE = "2026-11-29";

const carlos = { id: 3, name: "Carlos Souza" };

export function evento(id: number, status: "active" | "closed", hora: string): OvenEventPayload {
  return { id, status, user: carlos, created_at: `${HOJE}T${hora}:00-03:00` };
}

export function statusDoForno(state: OvenState): OvenStatusPayload {
  return {
    date: HOJE,
    state,
    last_event: state === "not_lit" ? null : evento(12, state, state === "active" ? "07:02" : "17:40"),
  };
}

export const aguardando: QueueLayerPayload = {
  id: 41,
  status: "waiting_bake",
  layer_index: 1,
  pan: "Redondo 20 cm",
  batter: "Pão de ló",
  order: { id: 7, code: "PED-0007", delivery_at: `${HOJE}T09:00:00-03:00` },
  item_position: 1,
  tier_level: 1,
  baking_at: null,
  baked_at: null,
};

export const assando: QueueLayerPayload = {
  ...aguardando,
  id: 42,
  status: "baking",
  layer_index: 2,
  baking_at: `${HOJE}T07:20:00.000-03:00`,
};

export const extra: QueueLayerPayload = {
  id: 90,
  status: "baking",
  layer_index: 1,
  pan: "Redondo 20 cm",
  batter: "Chocolate",
  order: null,
  item_position: null,
  tier_level: null,
  baking_at: `${HOJE}T07:15:00.000-03:00`,
  baked_at: null,
};

export const detalheDaCamada: CakeLayerDetailPayload = {
  id: 41,
  status: "waiting_bake",
  available: false,
  notes: null,
  tier_notes: "Sem açúcar",
  pan_spec: { id: 2, label: "Redondo 20 cm" },
  batter_type: { id: 1, label: "Pão de ló" },
  production: { batter_quantity_g: 600, bake_temp_c: 180, bake_time_min: 35 },
  technical_sheet: {
    id: 5,
    batter_quantity_g: 600,
    bake_temp_c: 180,
    bake_time_min: 35,
    notes: null,
    ingredients: [{ id: 9, name: "Farinha", quantity: "300.0", unit: "g" }],
  },
};
