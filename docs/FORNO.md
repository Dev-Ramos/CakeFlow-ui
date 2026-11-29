# Fila do Forno (front)

Contrato da API: `docs/API-forno.md` do repositório da API (F3: RN-11 a RN-17, RN-28, RN-34, RN-45 a RN-49). Código em `src/domains/oven`. Telas de referência no Stitch: "Fila do Forno", "Fila do Forno (Gaveta Ficha Técnica PED-0012)" e "Fila do Forno (Modal Criar Bolo Extra)".

## Rota, menu e permissões

| Rota | Tela | Permissão | Menu |
|---|---|---|---|
| `/fila-do-forno` | Fila do Forno (S-15) | `bake_list.index` | Fila do Forno |

Dentro da tela, cada parte depende da sua permissão:

| Parte | Permissão |
|---|---|
| Painel "Forno do dia" e histórico de hoje | `oven.view` |
| Acender, encerrar, reacender | `oven.toggle` |
| Botão "Ficha técnica" (gaveta) | `bake_list.read_sheet` |
| "Colocar no forno" e "Criar bolo extra" | `layers.start_bake` |
| "Saiu do forno" | `layers.finish_bake` |

## Estrutura

`api/ovenApi.ts` (status, eventos, fila, camada, transição, extras) · `hooks/useOven.ts` (chave `["oven", ...]`) · `types/oven.ts` · `lib/forno.ts` (rótulos, hora, `somarDias`, reacendimentos, posição da camada) · `components` (`PainelDoForno`, `FilaDeCamadas`, `BolosExtras`, `AcoesDaCamada`, `StatusDaCamada`, `FichaTecnicaGaveta`, `CriarExtrasDialog`) · `pages/FilaDoFornoPage.tsx` · `routes.tsx` · `test/`.

## Forno do dia

- `GET /oven_status` dá o estado (`not_lit`, `active`, `closed`) e a data de hoje no fuso do ateliê. A tela usa essa data como "hoje"; sem `oven.view`, calcula a data em `America/Sao_Paulo`.
- Ações (`POST /oven_events`):
  - **Forno ainda não aceso:** "Acender forno" envia `{ status: "active" }` sem pedir confirmação. "Não acender hoje" encerra o dia sem acender (o contrato permite), depois de confirmar.
  - **Forno ativo:** "Encerrar forno" pede confirmação ("Encerrar o forno do dia?") e envia `{ status: "closed" }`.
  - **Forno encerrado:** mostra o aviso "Forno encerrado para hoje: novas fornadas bloqueadas". "Reacender forno" avisa do custo (energia e novo pré-aquecimento) e envia `{ status: "active", confirm: true }`.
- `409 oven_already_*` (duas pessoas ao mesmo tempo) mostra um aviso e recarrega o painel. Qualquer ação recarrega o forno inteiro: estado, histórico e fila.
- **Histórico de hoje** (`GET /oven_events?date=`): hora, "Forno ativo" ou "Forno encerrado", e quem fez. Um `active` depois de um `closed` no mesmo dia ganha o selo "Reacendido".

## Fila

- `GET /bake_queue?date=` lista as camadas na ordem da API (entrega e desempates, RN-12) e os **bolos extras** numa seção própria.
- Cada linha mostra a hora da entrega ("Hoje" ou a data), o pedido (link para o detalhe), "Bolo N • Andar N • Camada N", forma e massa, o status ("Aguardando forno" ou "Assando", com "No forno desde HH:MM") e as ações.
- Chips de filtro na tela (Todas, Assando, Aguardando), com a contagem de cada um.
- **Seletor de dia:** anterior, próximo e "Voltar para hoje". Outro dia mostra a fila daquela data, só para leitura.
- **Somente leitura (RN-13):** "Colocar no forno" e "Criar bolo extra" só aparecem com o forno `active` **hoje**. Fora isso aparece o aviso "Fila somente leitura."
- **"Saiu do forno" fica sempre disponível** para as camadas que estão assando (com `layers.finish_bake`), mesmo com o forno encerrado: a API permite tirar do forno em qualquer estado (RN-28) e, sem isso, uma camada ficaria presa em "Assando".
- **Transições** (`POST /cake_layers/:id/transition`): enviam `to` e `from` (o status que a tela mostrava). Em `409 stale_status` aparece "Essa camada já tinha mudado. Recarregamos a fila." e a fila é recarregada. Outros erros (`oven_not_active`, `order_not_bakeable`, `invalid_transition`) mostram a mensagem da API. Depois de cada transição, a tela recarrega a fila e os pedidos, porque o status do pedido muda (`in_production`).

## Ficha técnica (gaveta)

`GET /cake_layers/:id`, numa gaveta lateral marcada "Somente leitura". O título é "Ficha técnica • PED-0007 • Andar 1"; para extras, "Ficha técnica • EXT-90".

- **Forma e massa, e "No forno":** vêm do snapshot `production` (massa crua em g, temperatura, tempo), que é o que vale para assar.
- **Ingredientes:** vêm da ficha atual (`technical_sheet`). Se ela não existe mais, a gaveta mostra um aviso.
- **Observações:** a do andar (`tier_notes`), a da camada e a da ficha.

## Bolos extras

- `POST /cake_layers` com `{ cake_layer: { pan_spec_id, batter_type_id, quantity, notes } }`.
- O diálogo tem forma e massa (comboboxes com busca em `/pan_specs/options` e `/batter_types/options`), quantidade de 1 a 50 e observações.
- Os extras nascem "Assando" e saem do forno pela mesma transição `to: "baked"`. Erros como `technical_sheet_missing` aparecem no toast global.

## Efeito nos pedidos

- **Formulário de pedido:** `422 oven_closed` mostra, no cartão "Entrega", o aviso "O forno já foi encerrado hoje." com a mensagem da API (quantas camadas precisariam assar) e a orientação "Escolha outra data de produção ou peça para reacender o forno". O formulário continua aberto.
- **Linha do tempo do pedido:** `bake_started` aparece como "Camada entrou no forno" e `bake_finished` como "Camada saiu do forno". `status_changed` já tinha rótulo.

## Testes

`src/domains/oven/test/FilaDoForno.test.tsx` (MSW) cobre:

- painel e histórico, com o reacendimento marcado;
- acender, encerrar e reacender (este com `confirm: true`);
- permissões do painel e da fila;
- ordem e seção de extras, e a data enviada;
- transições com `to` e `from`, e a fila só leitura que ainda deixa tirar do forno;
- `409 stale_status`, o filtro e a troca de dia;
- a gaveta da ficha técnica;
- a criação de extras e a validação de 1 a 50.

Em `orders/test`, um teste cobre os rótulos novos da linha do tempo e outro o `oven_closed`.

## O que o design mostra e a API não tem (não implementado)

- **Painel:** temperatura, câmaras ocupadas, "Assador do Turno" (o painel mostra quem fez o último evento), bancada e câmara.
- **Linhas da fila:** cliente e título do bolo, gramas de massa crua, "Camada 1 de 2" (o total de camadas do andar), o timer de minutos restantes e o estado "Resfriando".
- **Pedido em cancelamento:** não aparece na fila (a API o exclui), então o caso "Cancelamento em andamento, mas Saiu do forno ativo" do design não ocorre. Se ficar uma camada assando de um pedido em cancelamento, ela some da fila e não há como tirá-la do forno pela tela. Vale alinhar com a API.
- **"Imprimir ficha"** na gaveta.
- **Tela "Histórico do Forno" (Administração):** métricas, filtros por período e operador, paginação e exportação. A API só dá os eventos de um dia.
