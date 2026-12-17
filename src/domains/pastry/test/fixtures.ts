import type { QueueCakePayload } from "../types/pastry";

const DIA = "2026-12-10";

const andar = {
  level: 1,
  pan: "Redondo 20 cm",
  batter: "Pão de ló",
  layers_count: 2,
  fillings: ["Brigadeiro"],
  notes: null,
};

/** Bolo aguardando recheio, com as duas camadas assadas. */
export const aguardandoRecheio: QueueCakePayload = {
  id: 41,
  status: "waiting_fillment",
  list_status: "waiting_fillment",
  canceling: false,
  next_status: "filled",
  position: 1,
  title: "Bolo de aniversário",
  colors: "azul e branco",
  dedication_text: "Parabéns, Ana!",
  has_decoration: false,
  decorations: [],
  decoration_details: null,
  allergies_notes: null,
  notes: null,
  reference_image_url: null,
  layers: { baked: 2, total: 2 },
  tiers: [andar],
  order: {
    id: 12,
    code: "PED-0012",
    customer_name: "Ana Souza",
    status: "in_production",
    delivery_at: `${DIA}T09:00:00.000-03:00`,
    late: false,
  },
};

/** Camada ainda no forno: não dá para marcar como recheado. */
export const camadaNoForno: QueueCakePayload = {
  ...aguardandoRecheio,
  id: 42,
  position: 2,
  title: "Bolo Frozen",
  layers: { baked: 1, total: 2 },
  allergies_notes: "Alergia a amendoim",
  order: { ...aguardandoRecheio.order, id: 13, code: "PED-0013", customer_name: "Bruno Lima", late: true },
};

export const comDecoracao: QueueCakePayload = {
  ...aguardandoRecheio,
  id: 43,
  status: "filled",
  list_status: "filled",
  next_status: "decorating",
  title: "Naked cake",
  has_decoration: true,
  decorations: [
    {
      id: 1,
      kind: "plaque",
      description: "Nome da Carla",
      depends_on_cake: false,
      status: "pending",
      done_at: null,
      available: true,
    },
    {
      id: 2,
      kind: "painting",
      description: "Pintura azul",
      depends_on_cake: true,
      status: "pending",
      done_at: null,
      available: false,
    },
  ],
  decoration_details: "Placa dourada",
  reference_image_url: "https://exemplo.test/foto.png",
  decoration_image_urls: ["https://exemplo.test/d.jpg"],
  tiers: [
    {
      ...andar,
      pan: "Redondo 25 cm",
      pan_dimensions: {
        shape: "round",
        label: "25 cm de diâmetro",
        diameter_cm: 25,
        length_cm: null,
        width_cm: null,
        side_cm: null,
        height_cm: 7,
      },
    },
  ],
  order: { ...aguardandoRecheio.order, id: 14, code: "PED-0014", customer_name: "Carla Dias" },
};

export const decorando: QueueCakePayload = {
  ...comDecoracao,
  id: 44,
  status: "decorating",
  list_status: "decorating",
  next_status: "iced",
  title: "Bolo vintage",
};

/** Glacê pronto, com 2 das 3 decorações feitas: ainda não está finalizado. */
export const glacado: QueueCakePayload = {
  ...comDecoracao,
  id: 47,
  status: "iced",
  list_status: "iced",
  next_status: null,
  title: "Bolo glaçado",
  decorations: [
    {
      id: 3,
      kind: "plaque",
      description: "Parabéns",
      depends_on_cake: false,
      status: "done",
      done_at: "2026-12-10T10:00:00-03:00",
      done_by: { id: 7, name: "Marina Costa" },
    },
    {
      id: 4,
      kind: "glitter",
      description: "Glitter dourado",
      depends_on_cake: true,
      status: "done",
      done_at: "2026-12-10T10:20:00-03:00",
      done_by: { id: 7, name: "Marina Costa" },
    },
    { id: 5, kind: "pearls", description: "Pérolas brancas", depends_on_cake: true, status: "pending", done_at: null },
  ],
};

export const decorado: QueueCakePayload = {
  ...comDecoracao,
  id: 45,
  status: "decorated",
  list_status: "decorated",
  next_status: null,
  title: "Drip cake",
};

/** Pedido com cancelamento em andamento: o bolo fica onde estava, sem próximo passo. */
export const emCancelamento: QueueCakePayload = {
  ...aguardandoRecheio,
  id: 46,
  status: "cancelation_in_progress",
  list_status: "waiting_fillment",
  canceling: true,
  next_status: null,
  title: "Safari dourado",
  order: { ...aguardandoRecheio.order, id: 15, code: "PED-0015", customer_name: "Davi Alves", status: "cancelation_in_progress" },
};
