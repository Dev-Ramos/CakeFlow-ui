import type { DecorationKind, DecorationStatus } from "@/domains/orders/types/order";

/** Status do bolo (contrato, seção 1). */
export type CakeStatus =
  | "waiting_fillment"
  | "filled"
  | "decorating"
  | "iced"
  | "decorated"
  | "cancelation_in_progress"
  | "canceled";

/** Destinos possíveis de uma transição do bolo. */
export type CakeTransition = "filled" | "decorating" | "iced";

export interface QueueDecorationPayload {
  id: number;
  kind: DecorationKind;
  description: string;
  depends_on_cake: boolean;
  status: DecorationStatus;
  done_at: string | null;
  /** Quem concluiu; `null` enquanto pendente. */
  done_by?: { id: number; name: string } | null;
  /** Só na lista de decoração: `false` se depende do bolo e ele ainda não está `iced`. */
  available?: boolean;
}

export interface PanDimensionsPayload {
  shape: string;
  label: string;
  diameter_cm: number | null;
  length_cm: number | null;
  width_cm: number | null;
  side_cm: number | null;
  height_cm: number | null;
}

export interface QueueTierPayload {
  level: number;
  pan: string;
  batter: string;
  layers_count: number;
  fillings: string[];
  notes: string | null;
  /** Só na lista de decoração. */
  pan_dimensions?: PanDimensionsPayload;
}

export interface QueueCakePayload {
  id: number;
  status: CakeStatus;
  /** Status usado pelo filtro: um bolo em cancelamento fica onde estava. */
  list_status: CakeStatus;
  canceling: boolean;
  next_status: CakeTransition | null;
  position: number;
  title: string;
  colors: string | null;
  dedication_text: string | null;
  /** Derivado: o bolo tem alguma decoração. */
  has_decoration: boolean;
  /** Lista do confeiteiro: todas (com `status`). Lista de decoração: só as pendentes. */
  decorations: QueueDecorationPayload[];
  decoration_details: string | null;
  allergies_notes: string | null;
  notes: string | null;
  reference_image_url: string | null;
  /** Só na lista de decoração. */
  decoration_image_urls?: string[];
  layers: { baked: number; total: number };
  tiers: QueueTierPayload[];
  order: {
    id: number;
    code: string;
    customer_name: string;
    status: string;
    delivery_at: string;
    late: boolean;
  };
}

export interface PanDimensions {
  shape: string;
  label: string;
  heightCm: number | null;
}

export interface QueueTier {
  level: number;
  pan: string;
  batter: string;
  layersCount: number;
  fillings: string[];
  notes: string;
  panDimensions: PanDimensions | null;
}

export interface QueueDecoration {
  id: number;
  kind: DecorationKind;
  description: string;
  dependsOnCake: boolean;
  status: DecorationStatus;
  doneAt: string | null;
  doneByName: string | null;
  /** Pode ser concluída agora (só a lista de decoração diz; sem o campo, vale `true`). */
  available: boolean;
}

export interface QueueCake {
  id: number;
  status: CakeStatus;
  listStatus: CakeStatus;
  canceling: boolean;
  nextStatus: CakeTransition | null;
  position: number;
  title: string;
  colors: string;
  dedicationText: string;
  hasDecoration: boolean;
  decorations: QueueDecoration[];
  decorationDetails: string;
  allergiesNotes: string;
  notes: string;
  referenceImageUrl: string | null;
  decorationImageUrls: string[];
  layers: { baked: number; total: number };
  tiers: QueueTier[];
  order: {
    id: number;
    code: string;
    customerName: string;
    status: string;
    deliveryAt: string;
    late: boolean;
  };
}

export interface QueueParams {
  /** Vazio = todos os status. */
  status?: CakeStatus[];
  /** Dia de entrega inicial e final (inclusive), `YYYY-MM-DD`. */
  from?: string;
  to?: string;
}
