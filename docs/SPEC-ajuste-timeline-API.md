# Ajuste de linha do tempo e autoria — API (CakeFlow-api)

**Origem:** pedido do front para mostrar **quem fez cada ação**.

1. **Timeline do pedido**, da anotação do pedido até a entrega, com o nome de quem fez cada coisa.
2. **Timeline do bolo no modal de detalhes da Lista do Confeiteiro** (e da Decoração): do momento em que a primeira
   camada entrou no forno até a finalização geral (glacê e todas as decorações), com o nome de quem fez cada etapa.
   Só no modal, não no cartão da lista.
3. **Checklist de decorações** (detalhe do pedido e modal): "concluída por Fulano, às 10:32".

Base: `docs/API-decoracao.md`, `docs/API-confeitaria.md` e os serializers atuais (`OrderEventSerializer`,
`OrderSerializer`, `ItemQueueSerializer`).

## 0. Diagnóstico do que já existe

| Item | Hoje | Falta |
|---|---|---|
| `GET /orders/:id/events` | Todo evento traz `user: { id, name }` (`full_name`). Cobre `created`, `updated`, `status_changed`, `cancellation_*`, `canceled`, `bake_started`, `bake_finished`, `item_status_changed`, `decoration_status_changed`, `handed_over`. | Nada obrigatório. Ajustes de dados nos eventos de camada e decoração (seção 2). |
| `GET /orders/:id` | `created_by: { id, name }`. Decoração: só `done_by_id`. | `done_by` com nome (seção 1). |
| `GET /decorate_queue` e `GET /decoration_queue` | Decorações com `status`, sem autoria. Nenhum dado de usuário. | `done_by` e `done_at` na decoração (seção 1). |
| Timeline **do bolo** | Não existe. `GET /orders/:id/events` exige `orders.read`, que o confeiteiro e a designer podem não ter, e traz o pedido inteiro. | Endpoint novo (seção 3). |

## 1. Quem concluiu a decoração

Hoje `order_item_decorations.done_by_id` existe, mas só o id sai nos serializers e o front não tem como buscar o nome.

- `OrderSerializer` (decorações do bolo): manter `done_by_id` e `done_at`, e **acrescentar**
  `done_by: { id, name }` (`full_name`), `null` enquanto pendente ou se o usuário foi removido.
- `ItemQueueSerializer` (`/decorate_queue` e `/decoration_queue`): incluir em cada decoração `done_at` e
  `done_by: { id, name }`. Na `/decoration_queue` só vêm as pendentes, então os dois ficam `null`; na
  `/decorate_queue` vêm todas, com autoria nas concluídas.
- Carregar com `includes(:done_by)` para não gerar N+1.
- Sem mudança de permissão: quem vê o bolo já vê a decoração.

Formato final de uma decoração (campos novos em **negrito**):

```json
{
  "id": 5, "position": 3, "kind": "pearls", "description": "Pérolas brancas",
  "depends_on_cake": true, "status": "done",
  "done_at": "2026-12-16T10:32:00-03:00", "done_by_id": 7,
  "done_by": { "id": 7, "name": "Marina Costa" }
}
```

## 2. Dados dos eventos (para rotular e filtrar no front)

Os eventos já têm `user`. Faltam chaves em `data` para o front montar frases como "Bolo 1, andar 2, camada 1 entrou
no forno" e para ligar cada evento ao bolo certo.

| `kind` | `data` hoje | `data` novo |
|---|---|---|
| `bake_started`, `bake_finished` (`Layers::RecordLayerEvent`) | `layer_id`, `item_position`, `tier_level`, `layer_index` | **`item_id`**, **`title`** (título do bolo) |
| `item_status_changed` (`Items::RecordItemEvent`) | `item_id`, `item_position`, `title`, `automatic?` | sem mudança |
| `decoration_status_changed` (`Items::RecordDecorationEvent`) | `item_id`, `item_position`, `title`, `decoration_id`, `decoration_kind` | **`decoration_description`** |

- `item_id` nos eventos de camada é o que permite filtrar a timeline de **um** bolo (seção 3).
- `decoration_description` evita o front depender da decoração ainda existir na lista (a `/decoration_queue` só
  devolve as pendentes).
- O `user` do `item_status_changed` automático (`iced → decorated`, `data.automatic = true`) continua sendo quem
  concluiu a última decoração (ou marcou `iced`). O front mostra "(automático)" e o nome dessa pessoa.
- Eventos antigos sem as chaves novas: o banco é só de teste, então **sem backfill**. O front trata a ausência.
- Garantir ordem estável: eventos por `created_at ASC, id ASC`.

## 3. Endpoint novo: linha do tempo do bolo

```
GET /order_items/:id/events
```

Devolve os eventos **desse bolo**, do mais antigo para o mais novo, para o modal de detalhes.

**Quais eventos entram** (do pedido `order_id = item.order_id`):

| `kind` | Filtro |
|---|---|
| `bake_started`, `bake_finished` | `data->>'item_id' = :id` |
| `item_status_changed` | `data->>'item_id' = :id` |
| `decoration_status_changed` | `data->>'item_id' = :id` |

Ficam de fora os eventos do pedido (`created`, `updated`, `status_changed`, cancelamentos, `handed_over`): são do
pedido, não do bolo, e continuam só em `GET /orders/:id/events`.

**Início da timeline:** o primeiro `bake_started` do bolo, o que acontece naturalmente (não há evento de bolo antes
disso). Não precisa de filtro de data. **Fim:** o `item_status_changed` automático para `decorated` (finalização
geral); se o bolo ainda não terminou, a lista termina no último evento.

**Resposta `200`** (mesmo formato do `OrderEventSerializer`, sem `note`):

```json
{
  "data": [
    { "id": 301, "kind": "bake_started", "user": { "id": 3, "name": "Carlos Souza" },
      "from_status": null, "to_status": null,
      "data": { "item_id": 31, "title": "Naked cake", "item_position": 1, "tier_level": 1, "layer_index": 1, "layer_id": 200 },
      "created_at": "2026-12-16T07:10:00-03:00" },
    { "id": 305, "kind": "item_status_changed", "user": { "id": 4, "name": "Paula Reis" },
      "from_status": "waiting_fillment", "to_status": "filled",
      "data": { "item_id": 31, "item_position": 1, "title": "Naked cake" },
      "created_at": "2026-12-16T09:00:00-03:00" },
    { "id": 312, "kind": "decoration_status_changed", "user": { "id": 7, "name": "Marina Costa" },
      "from_status": "pending", "to_status": "done",
      "data": { "item_id": 31, "item_position": 1, "title": "Naked cake", "decoration_id": 5,
                "decoration_kind": "pearls", "decoration_description": "Pérolas brancas" },
      "created_at": "2026-12-16T10:32:00-03:00" },
    { "id": 313, "kind": "item_status_changed", "user": { "id": 7, "name": "Marina Costa" },
      "from_status": "iced", "to_status": "decorated",
      "data": { "item_id": 31, "item_position": 1, "title": "Naked cake", "automatic": true },
      "created_at": "2026-12-16T10:32:00-03:00" }
  ]
}
```

**Permissão** (nova policy `OrderItemPolicy#events?`, sem criar permissão no `permissions.yml`): basta **uma** destas:

- `decorate_list.index` (confeiteiro);
- `decoration_list.index` (designer);
- `orders.read` (quem já vê a timeline do pedido).

**Erros:** `401` sem login; `403` sem nenhuma das permissões; `404` bolo inexistente. Bolo cancelado ou pedido em
cancelamento continuam consultáveis (é só leitura).

**Implementação sugerida:** `OrderItemsController#events` (rota `get :events, on: :member` em `order_items`),
`authorize @item, :events?`, `@item.order.events.includes(:user)` filtrado como acima e reaproveitando
`OrderEventSerializer`. Índice em `order_events (order_id, created_at)` já existe; a busca por `data->>'item_id'`
roda sobre os eventos de um só pedido, então não precisa de índice novo.

## 4. Sem mudança

- `GET /orders/:id/events` mantém o contrato e a permissão `orders.read`. A timeline do pedido já cobre da anotação
  (`created`) até a entrega (`handed_over`), com o nome de quem fez cada evento.
- Nenhuma permissão nova. `user` continua `null` só se o usuário for removido (FK `order_events.user_id`).

## 5. Testes (API)

- `OrderSerializer`/`ItemQueueSerializer`: `done_by` com nome na decoração concluída e `null` na pendente; sem N+1.
- Eventos: `bake_started`/`bake_finished` com `item_id` e `title`; `decoration_status_changed` com
  `decoration_description`.
- `GET /order_items/:id/events`: só eventos do bolo (não mistura com outro bolo do mesmo pedido nem com eventos do
  pedido); ordem cronológica; inclui o `decorated` automático com `automatic: true`; `200` para
  `decorate_list.index`, `decoration_list.index` e `orders.read`; `403` sem nenhuma; `404` inexistente.

## 6. O que o front faz depois (para alinhar)

- **Detalhe do pedido:** checklist com "Concluída por {done_by.name} às {hora}"; a timeline do pedido já mostra o
  nome de cada evento e passa a nomear a camada ("Bolo 1, andar 2, camada 1 entrou no forno").
- **Modal de detalhes do bolo** (Lista do Confeiteiro e Decoração): seção "Linha do tempo" que chama
  `GET /order_items/:id/events` só ao abrir o modal (sem custo na lista), com data, hora, ação e nome. Na lista do
  confeiteiro as decorações concluídas mostram quem concluiu.
- Enquanto a API não publicar, o front não consegue entregar o item 2 (timeline do bolo) nem o nome nas decorações.

## 7. Decisões em aberto

1. **Quem aparece no `decorated` automático:** manter o último a agir (proposto) ou marcar como "Sistema"
   (`user: null`)? O front prefere o nome de quem concluiu a última etapa.
2. **Reabrir decoração:** o evento `decoration_status_changed` com `to_status: "pending"` já fica na timeline. Se um
   bolo `decorated` puder ser reaberto no futuro, a timeline do bolo precisa de um evento de volta de status.
