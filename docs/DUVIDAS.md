# Dúvidas e notificações internas (front)

Contrato da API: `docs/API-duvidas.md` do repositório da API (F5, RN-61 e RN-62), entregue conforme [SPEC-duvidas-API.md](SPEC-duvidas-API.md). Telas de referência no Stitch: "Dúvidas (Visão Usuário Comum)", "Dúvidas (Visão Super Admin)", "Modal Nova Dúvida (Destinatário e Tags)", "Dropdown de Notificações do Sino", "Confirmar marcar todas as notificações como lidas" e "Notificações".

## Como funciona

- Cada dúvida é um **chat** entre quem perguntou e a pessoa escolhida, ligado a um **pedido** (não a um bolo). **Sem status de dúvida.** Um usuário só vê os chats em que participa; o Super Admin (`questions.read_all`) vê todos.
- Quem pergunta escolhe o **destinatário**, o **pedido** e ao menos uma **tag** (decoração, horário de entrega, alteração de recheio, contato urgente), e escreve até 600 caracteres. O destinatário recebe a notificação e responde no chat.
- O e-mail é só da API: no máximo um, na criação do chat. O front não mostra nem controla.
- Notificação interna a cada chat novo e a cada mensagem, para quem não é o autor. Abrir o chat marca as mensagens e as notificações dele como lidas.
- **Sem tempo real:** o front faz polling. Contadores do sino e do menu a cada 45 s, lista de conversas a cada 30 s, chat aberto a cada 10 s.

## Rotas, menu e permissões

| Rota | Tela | Permissão | Menu |
|---|---|---|---|
| `/duvidas` e `/duvidas/:chatId` | Dúvidas (S-22): lista à esquerda, chat à direita | `questions.index` | Dúvidas (selo de chats não lidos) |
| `/notificacoes` | Todas as notificações do usuário | qualquer usuário logado | "Ver todas as notificações" no sino |

Dentro das telas:

| Parte | Permissão |
|---|---|
| "Nova dúvida" e o botão **Dúvida** dos cartões da confeitaria e da decoração | `questions.create` |
| Caixa de resposta do chat | `can_reply` do chat (vem de `questions.create`) |
| Filtros de usuário, período, situação do pedido e tag; ver todas as conversas | `questions.read_all` |
| "Ver pedido completo" no chat | `orders.read` |

## Estrutura

- `domains/doubts` — `api/doubtsApi.ts`, `hooks/useDoubts.ts` (chave `["doubts", ...]`), `types`, `lib` (tags, cargos, entrega, filtros), `schemas/novaDuvidaSchema.ts`, `components` (`CartaoDaConversa`, `PainelDoChat`, `MensagemDoChat`, `FiltrosDeSupervisao`, `NovaDuvidaDialog`, `CampoDeTags`), `pages/DuvidasPage.tsx`, `routes.tsx`, `test/`.
- `domains/notifications` — `api/notificationsApi.ts`, `hooks` (`useNotifications`, `useMarcarTodasComoLidas`), `components` (`SinoDeNotificacoes`, `ItemDeNotificacao`), `pages/NotificacoesPage.tsx`, `routes.tsx`, `test/`. A `Topbar` usa o `SinoDeNotificacoes` e a `Sidebar` usa `useUnreadCounts` para o selo de Dúvidas.
- `ui` ganhou `Contador` (selo numérico), `Popover` (painel sob um gatilho; fecha ao clicar fora e com Esc) e `lib/quando.ts` (`quandoCurto`, `quandoNaLista`, `tempoRelativo`, `rotuloDoDia`).
- `notifications` consome `types` e `lib` de `doubts` (pessoa, tags); `doubts` consome `hooks` de `notifications` só para invalidar o cache.

## Telas

- **Dúvidas:** a conversa aberta vem da URL. Na lista, cada conversa mostra pedido e cliente, "de → para", o papel ("Você perguntou", "Para você" ou "Somente leitura de supervisão"), tags, a última mensagem, a entrega e o selo de não lidas; pedido cancelado aparece com o selo "Cancelado". O Super Admin vê também o cargo ao lado dos nomes e a barra de filtros (usuário, pedido ou mensagem, período, situação do pedido, tags e "Limpar filtros"); quem não é Super Admin nunca envia esses filtros, porque a API responde `403 forbidden_filter`. No celular a lista e o chat se alternam.
- **Chat:** cabeçalho com pedido, entrega, bolos e andares, tags e participantes; mensagens por dia (minhas à direita); o Super Admin que só observa responde como ele mesmo ("Respondendo como…") e a API notifica os dois participantes. Sem `can_reply`, o chat é só leitura.
- **Nova dúvida:** modal com destinatário (busca no servidor, só quem pode responder), pedido (busca por código ou cliente, sem exigir `orders.*`), tags (chips) e a mensagem com contador "N / 600". Se já existia chat com a mesma pessoa no pedido, a API soma a mensagem e o front avisa. O botão **Dúvida** dos cartões abre o modal com o pedido já escolhido (`/duvidas?nova=1&pedido=12&codigo=PED-0012`).
- **Sino:** contador de não lidas; o dropdown lista só as não vistas (as 20 mais recentes), com "Marcar todas como lidas" no topo (pede confirmação; o dropdown continua aberto se o usuário cancelar) e "Ver todas as notificações" no rodapé fixo. Clicar numa notificação marca como lida e abre o chat.
- **Notificações:** todas, lidas e não lidas, com busca, remetente, pedido, período, tag e situação, e paginação com seletor de itens por página. Notificação sem chat acessível (`question_chat_id` nulo) não abre chat.

## Decisões e limites

- **Situação "Lidas":** a API só filtra por `unread=true`. O filtro de situação tem "Todas" e "Não lidas".
- **Tags:** os rótulos ficam no front (`lib/doubts.ts`); o endpoint `GET /question_chats/tags` existe, mas não é usado.
- **Cargo:** a API manda o nome cadastrado; só `superadmin` é traduzido para "Super Admin".
- **Não implementado:** botão "Ficha técnica" e ligar para o cliente (o contrato não oferece), anexos, "Tag de alerta" e "Confirmar instrução" do primeiro desenho, busca da topbar, notificações em tempo real.
- **Selo do menu × "marcar todas":** marcar todas as notificações não zera o selo de Dúvidas; ele só zera ao abrir cada chat (comportamento da API).

## Testes

`doubts/test/Duvidas.test.tsx` (lista, papéis, filtros de supervisão e o que um usuário comum não envia, chat, marcar como lido, envio, nova dúvida e validações), `notifications/test/Notificacoes.test.tsx` (contador, dropdown, clique, confirmação, tela com filtros), `ui/lib/quando.test.ts`, o selo no `Sidebar.test.tsx` e o botão Dúvida em `pastry/test/Pastry.test.tsx`.
