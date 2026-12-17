# Dúvidas (chats) e notificações internas: o que o front espera da API (F5)

> **Entregue.** A API publicou o contrato em `docs/API-duvidas.md` e o front foi implementado em cima dele: ver [DUVIDAS.md](DUVIDAS.md). Este arquivo fica como registro do pedido e das decisões D1 a D5 (a API manteve o e-mail na criação e adotou as demais propostas).

**Substitui** a primeira versão desta spec e **muda o modelo** do `docs/API-duvidas.md` da API (que tratava dúvida como mensagem solta do pedido, com leitura aberta a quem tem `questions.index`). Como o banco é só de teste, não há migração: as rotas `/questions` e `/orders/:id/questions` podem ser trocadas pelas abaixo.

**Telas validadas no Stitch** (projeto "Cakeflow Confeitaria Web System"):
"Dúvidas (Visão Usuário Comum)", "Dúvidas (Visão Super Admin)", "Modal Nova Dúvida (Destinatário e Tags)", "Dropdown de Notificações do Sino", "Confirmar marcar todas as notificações como lidas" e "Notificações".

## 1. Regras de negócio

1. **Chat por pessoa e pedido.** Cada dúvida abre um chat entre quem perguntou (remetente) e a pessoa escolhida (destinatário), ligado a um pedido. Um usuário X nunca vê o chat de um usuário Y no mesmo pedido.
2. **Quem vê o quê.** O usuário só lista e abre os chats em que é remetente ou destinatário. Quem tem `questions.read_all` (Super Admin) vê **todos** os chats, mesmo sem ser escolhido, e pode filtrar por usuário, pedido, data, situação do pedido e tag.
3. **O remetente escolhe o destinatário** (um usuário do sistema) ao criar a dúvida. Isso evita o e-mail ao Super Admin quando quem deve responder é o gerente.
4. **Pedido e tags são obrigatórios** na criação (pelo menos uma tag). Mensagem de 1 a 600 caracteres.
5. **Sem status de dúvida.** O chat não abre nem fecha. O "status" que o Super Admin filtra é a **situação do pedido**.
6. **Notificação interna** a cada chat criado e a cada mensagem nova, para quem **não** é o autor e ainda não viu. O sino mostra a quantidade de não lidas.
7. **Abrir o chat marca as notificações dele como lidas** para quem abriu.
8. **E-mail:** só na **criação do chat**, só para o destinatário. Respostas nunca geram e-mail. A falha do envio não desfaz a dúvida (RN-68). Ver decisão D1.
9. Vale para pedido em qualquer situação (inclusive cancelado e concluído): o chat é só registro.

## 2. Modelo de dados

**`question_chats`**

| Campo | Observação |
|---|---|
| `id`, `order_id` | FK `orders` |
| `asker_id`, `recipient_id` | FK `users`; `asker_id != recipient_id` |
| `tags` | lista de strings do enum da seção 5 (mínimo 1) |
| `last_message_at` | para ordenar e filtrar |
| `created_at` | |

Índice único `(order_id, asker_id, recipient_id)` (ver D2). Índices em `(asker_id, last_message_at)` e `(recipient_id, last_message_at)`.

**`question_messages`**: `id`, `question_chat_id`, `author_id`, `body` (1 a 600, sem espaços nas pontas), `created_at`.

**`question_chat_reads`**: `question_chat_id`, `user_id`, `last_read_message_id`. Base do `unread_count` por chat. Só existe para remetente e destinatário.

**`notifications`** (genérica, outros avisos virão depois):

| Campo | Observação |
|---|---|
| `id`, `recipient_id` | índice `(recipient_id, read_at, created_at)` |
| `kind` | `question_chat_created` ou `question_message_created` |
| `actor_id` | quem causou (remetente da mensagem) |
| `question_chat_id`, `question_message_id`, `order_id` | destino do clique |
| `data` | jsonb: `order_code`, `customer_name`, `excerpt` (até 120 caracteres), `tags` |
| `read_at`, `created_at` | |

As notificações nascem **na mesma transação** da mensagem. O e-mail é agendado no `after_commit` (fila `mailers`).

## 3. Permissões

| Permissão | Libera |
|---|---|
| `questions.index` | Ver os próprios chats e as mensagens deles. |
| `questions.create` | Criar chat e responder. |
| `questions.read_all` (**nova**) | Ver todos os chats e usar os filtros de usuário. |

- Notificações: qualquer usuário logado, **só as próprias**, sem permissão nova.
- O destinatário escolhido precisa ter `questions.index` e `questions.create`, senão não conseguiria responder.
- Chat que o usuário não pode ver responde **`404`** (nunca `403`), para não revelar que existe.
- Como no contrato atual, a autorização vem **antes** de buscar o recurso e de validar o corpo.
- Super Admin recebe as três. Cabe à dona ajustar os outros cargos (inclusive se a Atendente entra no fluxo; hoje ela não tem `questions.*`).

## 4. Endpoints

Todos exigem login. Paginação no padrão `{ data, meta: { page, limit, count, pages } }`. Datas ISO com `-03:00`.

### 4.1 `GET /question_chats` — lista de conversas (`questions.index`)

Parâmetros: `page`, `limit`, `search` (código do pedido, cliente e texto das mensagens, sem acento), `unread=true`, `role=asker|recipient` ("Você perguntou" / "Para você").

Só com `questions.read_all`: `user_id` (remetente **ou** destinatário), `asker_id`, `recipient_id`, `from`, `to` (dias, sobre `last_message_at`), `order_status[]` (`status[]=a&status[]=b`), `tags[]`. Sem a permissão esses filtros respondem `403 { code: "forbidden_filter" }`.

Ordem: `last_message_at` decrescente.

```json
{
  "data": [{
    "id": 7,
    "order": { "id": 12, "code": "PED-0012", "customer_name": "Ana Souza", "status": "booked",
              "delivery_at": "2026-12-18T11:30:00-03:00", "cake_titles": ["Bolo Frozen Encantado"] },
    "asker":     { "id": 4, "name": "Júlia", "roles": ["Confeiteiro"], "image_url": null },
    "recipient": { "id": 1, "name": "Dona Lúcia", "roles": ["Super Admin"], "image_url": null },
    "tags": ["decoration", "delivery_time"],
    "my_role": "asker",
    "messages_count": 4,
    "unread_count": 2,
    "last_message": { "id": 31, "body": "Pode manter rosa claro...", "author": { "id": 1, "name": "Dona Lúcia" },
                      "created_at": "2026-12-18T10:14:00-03:00" },
    "created_at": "2026-12-18T09:58:00-03:00"
  }],
  "meta": { "page": 1, "limit": 20, "count": 1, "pages": 1, "unread_chats": 1 }
}
```

- `my_role`: `asker`, `recipient` ou `null` (Super Admin só observando). Nesse caso `unread_count` é `0`.
- `meta.unread_chats`: quantos chats têm mensagem não vista pelo usuário (selo do item **Dúvidas** no menu).

### 4.2 `GET /question_chats/:id` — cabeçalho do chat (`questions.index`)

Mesmo item da lista, mais `can_reply` (boolean) e, em `order`, o necessário para o cabeçalho sem exigir `orders.read`: `items: [{ id, position, title, tiers_count }]`. Sem preço e sem telefone. `404` se o usuário não pode ver.

### 4.3 `GET /question_chats/:id/messages` — mensagens (`questions.index`)

Da mais antiga para a mais nova. Sem paginação (limite de 600 caracteres por mensagem). `after_id` devolve só as novas (polling do chat aberto).

```json
{ "data": [{ "id": 30, "body": "Qual a cor da fita?", "created_at": "2026-12-18T09:58:00-03:00",
             "author": { "id": 4, "name": "Júlia", "roles": ["Confeiteiro"], "image_url": null } }] }
```

`author` é `null` se o usuário foi removido.

### 4.4 `POST /question_chats` — nova dúvida (`questions.create`)

Corpo: `{ "question_chat": { "order_id": 12, "recipient_id": 1, "tags": ["decoration"], "body": "..." } }`

- `201` com o chat (formato do 4.2). Cria o chat e a primeira mensagem na mesma transação, gera a notificação `question_chat_created` para o destinatário e agenda o e-mail.
- Se já existe chat do mesmo remetente com o mesmo destinatário no pedido: `200` com o chat existente e a mensagem acrescentada (e notificação `question_message_created`, sem e-mail). Ver D2.

| Status | Quando |
|---|---|
| 400 | Falta o objeto `question_chat`. |
| 403 | Sem `questions.create`. |
| 404 | Pedido ou destinatário inexistente. |
| 422 | `{ "code": "invalid", "errors": [...] }`: corpo vazio ou acima de 600, nenhuma tag ou tag inválida, destinatário igual ao remetente. |
| 422 | `{ "code": "recipient_cannot_answer" }`: destinatário sem `questions.index`/`questions.create`. |

### 4.5 `POST /question_chats/:id/messages` — responder (`questions.create`)

Corpo: `{ "message": { "body": "..." } }`. `201` com a mensagem. Quem pode: remetente, destinatário ou quem tem `questions.read_all`.

Notificação `question_message_created` para o outro participante. Se quem escreve é um Super Admin que não participa, notifica **os dois** participantes. `404` se não pode ver o chat; `422` para corpo vazio ou acima de 600.

### 4.6 `POST /question_chats/:id/read` — marcar o chat como lido (`questions.index`)

`204`. Atualiza `last_read_message_id` e marca como lidas as notificações desse chat para o usuário. Idempotente. Para quem só observa (Super Admin sem participar), não faz nada e responde `204`.

### 4.7 Opções para o modal e os filtros

Formato `{ data: [{ value, label, hint }] }`, com `search`.

| Endpoint | Para quê | Regra |
|---|---|---|
| `GET /question_chats/recipients?search=` | "Para quem é a dúvida" | `questions.create`. Usuários ativos com `questions.index` e `questions.create`, sem o próprio usuário. `hint` = cargo, mais `image_url`. |
| `GET /question_chats/orders?search=` | "Pedido" | `questions.create`, **sem exigir `orders.*`**. Busca por código ou cliente. `hint` = entrega ("Hoje 11:30"), mais `status`. |
| `GET /question_chats/tags` | Chips de tag | `questions.create`. Lista fixa da seção 5. |
| `GET /question_chats/participants?search=` | Filtro "Usuário" do Super Admin | `questions.read_all`. Usuários que participam de algum chat. |

### 4.8 Notificações (qualquer usuário logado, só as próprias)

**`GET /notifications`**

Parâmetros: `page`, `limit`, `unread=true`, `search` (texto da mensagem), `order_search` (código ou cliente), `actor_id`, `tags[]`, `from`, `to`. Ordem: mais recentes primeiro. O dropdown usa `unread=true&limit=10` e carrega mais ao rolar; a tela completa usa tudo, paginado.

```json
{
  "data": [{
    "id": 90, "kind": "question_message_created", "read_at": null, "created_at": "2026-12-18T10:14:00-03:00",
    "actor": { "id": 1, "name": "Dona Lúcia", "roles": ["Super Admin"], "image_url": null },
    "question_chat_id": 7, "question_message_id": 31,
    "order": { "id": 12, "code": "PED-0012", "customer_name": "Ana Souza" },
    "tags": ["decoration"], "excerpt": "Pode manter rosa claro no detalhe dos babados..."
  }],
  "meta": { "page": 1, "limit": 10, "count": 4, "pages": 1, "unread_count": 4 }
}
```

Se a notificação aponta para um chat que o usuário deixou de poder ver, `question_chat_id` vem `null` e o front não abre o chat.

| Endpoint | Resposta |
|---|---|
| `GET /notifications/unread_count` | `{ "unread_notifications": 4, "unread_chats": 2 }`, leve, para o polling do sino e do selo do menu. |
| `PATCH /notifications/:id/read` | `204`, idempotente. `404` se for de outro usuário. |
| `POST /notifications/read_all` | `204`. Marca todas as **não lidas do usuário** (o front só chama depois da confirmação). |
| `GET /notifications/actors?search=` | Opções do filtro "Remetente" (quem já me notificou), formato da seção 4.7. |

## 5. Enums

`tags` (valor → rótulo):

| Valor | Rótulo |
|---|---|
| `decoration` | Dúvida de decoração |
| `delivery_time` | Horário de entrega |
| `filling_change` | Alteração de recheio |
| `urgent_contact` | Contato urgente com cliente |

`kind` de notificação: `question_chat_created`, `question_message_created`.

## 6. Tempo real e e-mail

- **Sem WebSocket na F5.** O front faz polling: `GET /notifications/unread_count` a cada 30 a 60 s e `GET /question_chats/:id/messages?after_id=` a cada ~10 s só com o chat aberto. Se a API preferir ActionCable depois, o contrato dos payloads não muda.
- **E-mail** (se mantido, D1): na criação do chat, para o destinatário. Assunto "Nova dúvida sobre o pedido PED-xxxx", com pedido, cliente, entrega, remetente, tags, texto e o link `/duvidas/:id`. Nada em respostas.

## 7. Decisões em aberto

| # | Decisão | Proposta |
|---|---|---|
| D1 | Manter o e-mail na criação do chat? As telas dizem "não é preciso mandar e-mail". | Manter só ao destinatário, na criação. Se a dona preferir só notificação interna, basta não agendar o job. |
| D2 | A chave do chat é "usuário e pedido". Se o mesmo remetente perguntar a **outra pessoa** no mesmo pedido, é outro chat? | Chave `(pedido, remetente, destinatário)`: pessoa nova = chat novo; mesma pessoa = reaproveita o chat. |
| D3 | Uma notificação por mensagem ou uma por chat (somando as mensagens não vistas)? | Uma por mensagem, simples. Se virar ruído, juntar por chat. |
| D4 | Super Admin que não participa e responde: vira participante? | Não vira. Responde como observador e os dois participantes são notificados. |
| D5 | Atendente fora do fluxo (sem `questions.*`). | A dona decide pelos cargos; sem mudança de código. |

## 8. Testes sugeridos (API)

- Visibilidade: X não vê (nem por id: `404`) o chat de Y no mesmo pedido; `read_all` vê todos; filtros de admin dão `403` sem a permissão.
- Criação: tags vazias, tag inválida, mais de 600 caracteres, destinatário igual ao remetente, destinatário sem permissão, pedido cancelado (permitido).
- Unicidade: mesma tripla reaproveita o chat e não duplica sob concorrência (índice único).
- Notificações: 1 por destinatário certo (autor nunca recebe); resposta de Super Admin observador notifica os dois; abrir o chat (`read`) zera as do chat; `read_all` zera só as do usuário.
- E-mail: 1 na criação, 0 nas respostas; falha do job não desfaz a dúvida.
- `unread_count`/`unread_chats` coerentes; polling `after_id`; ordem por `last_message_at`.
- Autorização antes do `404` e da validação, como no contrato atual.

## 9. Telas do front e seus endpoints

| Tela | Endpoints |
|---|---|
| Dúvidas (usuário comum e Super Admin) | 4.1, 4.2, 4.3, 4.5, 4.6, `participants` (só Super Admin) |
| Modal Nova dúvida | `recipients`, `orders`, `tags` e 4.4 |
| Selo do menu e do sino | `unread_count` |
| Dropdown do sino | `GET /notifications?unread=true` e `PATCH …/read` ao clicar |
| Confirmar "marcar todas como lidas" | `POST /notifications/read_all` |
| Notificações | `GET /notifications` com filtros, `actors`, `PATCH …/read` |
