# Confeitaria, decoração e entrega (front)

Contrato da API: `docs/API-confeitaria.md` do repositório da API (F4: RN-10, RN-18 a RN-24, RN-26, RN-28, RN-60). Código em `src/domains/pastry` (as duas listas) e, para a entrega e a retirada, em `src/domains/orders`. Telas de referência no Stitch: "Lista do Confeiteiro" e "Decoração".

## Rotas, menu e permissões

| Rota | Tela | Permissão | Menu |
|---|---|---|---|
| `/lista-do-confeiteiro` | Lista do Confeiteiro (S-17) | `decorate_list.index` | Lista do Confeiteiro |
| `/decoracao` | Decoração (S-19) | `decoration_list.index` | Decoração |

Dentro das telas:

| Parte | Permissão |
|---|---|
| "Marcar como recheado", "Iniciar glacê" e "Glacê pronto" (destinos `filled`, `decorating` e `iced`) | `items.update_status` |
| "Concluir" de cada decoração (e reabrir, sem botão ainda) | `items.update_decoration_status` |
| "Registrar entrega" / "Registrar retirada" (detalhe do pedido) | `orders.handover` |

O confeiteiro move o bolo (`items.update_status`); a designer só conclui decorações e **não** move o bolo (a API responde 403 na transição).

## Estrutura

`api/pastryApi.ts` (lista do confeiteiro, lista de decoração, transição) · `hooks/usePastry.ts` (chave `["pastry", ...]`) · `types/pastry.ts` · `lib/pastry.ts` (etapas, permissões, rótulos dos botões, períodos, resumo) · `components` (`ListaDeProducao`, `CartaoDoBolo`, `FiltrosDaLista`) · `pages` (`ListaDoConfeiteiroPage`, `DecoracaoPage`, ambas finas) · `routes.tsx` · `test/`.

As duas telas usam o mesmo componente `ListaDeProducao` (período, etapas, resumo); a variante escolhe o cartão: `CartaoDoBolo` (confeiteiro) ou `CartaoDeDecoracao` (decoração).

## As listas

- **Cartão do bolo (enxuto):** entrega (hora, ou data e hora se não for hoje), pedido, cliente, etapa, título, cores, formato (formas dos andares, sem repetir), **recheios em destaque** (badges, sem repetir entre andares), foto de referência pequena, alergias, aviso de cancelamento e camadas assadas. **Ver detalhes** (ou a foto) abre um modal (`DetalhesDoBoloDialog`) com a foto grande, dedicatória, decoração, observações, andares (forma, massa, camadas, recheios, observação), e na decoração as imagens e as medidas da forma (`pan_dimensions`). Não há mais link para `/pedidos/:id`, então a lista não depende de `orders.read`.
- **Ordem:** a da API (entrega, pedido e posição do bolo). Sem paginação e sem valores.
- **Período de entrega:** Ontem, Hoje, Amanhã ou Personalizado (de, até). Vai como `from` e `to` (dias de entrega). A API sempre inclui os **atrasados**, mesmo fora do período. "Hoje" é a data de São Paulo.
- **Etapas:** um chip por status do bolo, com a contagem. O front pede à API **todos** os status e filtra aqui, porque cada chip precisa da sua contagem e a lista não é paginada. Começam marcadas as etapas em andamento (confeiteiro: aguardando recheio, recheado, aguardando decoração, decorando; decoração: aguardando decoração e decorando). Sem nenhuma marcada, mostra todos.
- **Bolo em cancelamento** (RN-28 d): fica na etapa em que estava (`list_status`), com o aviso "Cancelamento em andamento" e sem botão de avanço; também tem o seu chip.
- **Resumo no topo:** atrasados, com forno pendente e no prazo (cada bolo conta uma vez, nessa ordem).

## Avanço do bolo

- Um botão único, pelo `next_status` do bolo, na lista do confeiteiro: recheado, iniciar glacê, glacê pronto. Na decoração o botão é por decoração ("Concluir").
- `POST /order_items/:id/transition` envia `to` e `from` (o status que a tela mostrava). A lista e os pedidos são recarregados depois, porque o último bolo decorado leva o pedido a `waiting_pickup` ou `waiting_delivery`.
- **Recheado só com todas as camadas assadas:** com camada pendente o botão fica desligado e aparece "Aguardando as camadas assarem" (a API responderia `layers_not_baked`).
- **Erros:** `409 stale_status` mostra "Esse bolo já tinha mudado" e recarrega; os demais (`order_cancelation_in_progress`, `layers_not_baked`, `invalid_transition`, `order_canceled`) mostram a mensagem da API.

## Entrega e retirada (em `orders`)

- No detalhe do pedido, com o pedido em `waiting_delivery` ou `waiting_pickup` e a permissão `orders.handover`, aparece "Registrar entrega" ou "Registrar retirada" (pelo tipo do pedido). Pede confirmação e faz `POST /orders/:id/handover`; o pedido vira Concluído e deixa de ser editável.
- Duas pessoas ao mesmo tempo: a segunda recebe `order_not_ready_for_handover` (toast da API) e o pedido é recarregado já concluído.
- **Linha do tempo:** `item_status_changed` aparece como "Bolo 1 · título mudou de etapa — Recheado" e `handed_over` como "Entrega registrada" ou "Retirada registrada" (pelo `fulfillment_type`).

## Correções que vieram junto

- **Filtro de situação com vários valores:** o Axios com `indexes: null` tira os colchetes (`status=a&status=b`) e o Rails só lê o último. As listas agora usam `indexes: false` (`status[]=a&status[]=b`), inclusive a lista de pedidos, que tinha o mesmo defeito.
- **Datas:** `hojeEmSaoPaulo` e `somarDias` foram para `orders/lib/datas.ts` e servem ao forno e às listas.

## Testes

`src/domains/pastry/test/Pastry.test.tsx` (MSW): campos da lista, parâmetros enviados (`status[]`, `from`, `to`), troca de período e período personalizado, etapas e contagens, bolo em cancelamento, avanço com `to` e `from`, trava do recheio com camada pendente, permissão do destino, `409 stale_status` e a decoração (imagens, medidas, rótulos). Em `orders/test`, a entrega e a retirada (confirmação, permissão, status, corrida) e os rótulos novos da linha do tempo.

## Dúvida

Os cartões da lista do confeiteiro e da decoração têm o botão **Dúvida** (`questions.create`): leva a `/duvidas?nova=1&pedido=<id>&codigo=<código>`, que abre o modal de nova dúvida com o pedido já escolhido. A dúvida é do pedido, não do bolo. Ver [DUVIDAS.md](DUVIDAS.md).

## Não implementado

- **Dados do design que a API não manda:** telefone do cliente, paleta de cores com códigos, passo a passo ("Instrução de higiene"), tempo em bancada, quem está decorando e "70% pronto", temperatura e umidade, câmara fria, foto de auditoria, "Liberar para expedição" na decoração (a entrega é registrada no detalhe do pedido).
- **"Pausar decoração"** e **"Revisar / retocar"**: o contrato não tem volta de status.
- **Busca** da barra superior, que o design mostra nas duas telas.


## Ajuste de decoração (status `iced` e decorações por bolo)

Contrato: `docs/API-decoracao.md` do repositório da API (substitui, no F4, o status do bolo, a lista de decoração e a transição).

- **Status do bolo:** `waiting_fillment → filled → decorating (Sendo glaçado) → iced (Glaçado) → decorated (Finalizado)`. Não existe mais `waiting_decoration`. `decorated` é **automático** (glacê pronto e todas as decorações `done`); o front nunca o envia.
- **Lista do confeiteiro:** botão único pelo `next_status`: "Marcar como recheado", "Iniciar glacê", "Glacê pronto"; permissão `items.update_status` para os três. Em `iced` não há botão e o cartão mostra o selo **Decorações 2/3** (feitas/total, vindas de `decorations`) até a designer terminar.
- **Decoração (S-19):** `CartaoDeDecoracao`, um por bolo, só com as decorações **pendentes** (a API não devolve as concluídas aqui). Cada uma tem "Concluir" (`PATCH /order_items/:id/decorations/:id`, `status=done`, `items.update_decoration_status`). A que depende do bolo vem com `available: false` e fica desligada com "Aguardando glacê". Erros: `cake_not_iced`, `cake_decorated`, `order_canceled` e `order_cancelation_in_progress` viram aviso e recarregam a lista.
- **Reabrir** (`status=pending`) está pronto na API (`setDecorationStatus`) mas **sem botão**: a fila só traz pendentes. Fica como pendência (ver `SPEC-DECISOES.md`).
- Etapas iniciais das duas listas (padrão da API): aguardando recheio, recheado, sendo glaçado, glaçado.

### Linha do tempo do bolo (só no modal de detalhes)

- O modal "Ver detalhes" (Lista do Confeiteiro e Decoração) busca `GET /order_items/:id/events` **só ao abrir** (`useItemEvents`); a lista não faz essa chamada. Mostra do primeiro forno até o bolo finalizado (camadas, etapas, decorações e o `decorated` automático), cada evento com data, hora e o nome de quem fez. Sem eventos: "A linha do tempo começa quando a primeira camada entra no forno".
- Permissão da API: `decorate_list.index`, `decoration_list.index` ou `orders.read`. A decoração concluída também mostra "por {done_by.name}" no modal (a `/decoration_queue` só traz pendentes).
- Contrato: `SPEC-ajuste-timeline-API.md` (decisões em aberto: o `user` do `decorated` automático é quem concluiu a última etapa).
