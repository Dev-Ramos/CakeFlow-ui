# Pedidos e Preços e acréscimos (front)

Contrato da API: `docs/API-precos-e-pedidos.md` do repositório da API. Código em `src/domains/orders` e `src/domains/pricing`.

## Rotas, menu e permissões

| Rota | Tela | Permissão | Menu |
|---|---|---|---|
| `/pedidos` | Lista (S-12) | `orders.index` | Pedidos |
| `/pedidos/novo` | Novo pedido (S-13) | `orders.create` | — |
| `/pedidos/:id` | Detalhe (S-14) | `orders.read` | — |
| `/pedidos/:id/editar` | Editar (S-13) | `orders.update` | — |
| `/administracao/solicitacoes-de-cancelamento` | Solicitações (S-24) | `orders.approve_cancel` | Administração |
| `/administracao/precos` | Preços e acréscimos (S-23) | `pricing.index` (editar: `pricing.update`) | Administração |

Sem `orders.view_prices` a API não manda nenhum campo de valor; a tela então não mostra coluna de total, bloco "Valores" nem pede `price_preview`.

## Preços e acréscimos (`domains/pricing`)

- Quatro cartões: **valor da camada por forma** (`/pricing/pan_specs`), **acréscimo por recheio** (`/pricing/fillings`), **outros valores** (`/pricing/settings`) e **simulador**.
- Valores são digitados com máscara de reais, preenchida da direita (`4550` → `45,50`, até `9.999.999,99`), e enviados em **centavos** inteiros (`mascararMoeda`/`limparMoeda` em `ui/lib/formatadores.ts`). Apagar tudo deixa o campo vazio; `0` no campo vazio vira `0,00`. Acréscimo `0` é válido e conta como "definido".
- **Salvar valores** envia uma requisição por linha alterada (`PUT`) e uma `PATCH` para os globais (só as chaves da tela; campo em branco vira `null`). Só entram no envio as linhas cujo texto difere do que veio da API. Linha que falha continua na tela com o erro da API; as demais saem. Não há transação entre linhas.
- Aviso fixo: alterar valores não muda pedidos já criados.
- **Simulador:** um bolo (até 3 andares, forma, camadas e recheios), blindagem e entrega. Reaproveita `POST /orders/price_preview` e mostra o passo a passo. Só calcula com forma e ao menos um recheio em cada andar.
- Não implementado: remover preço (`DELETE`, só para item inativo) — a API do front existe (`removePanSpecPrice`/`removeFillingPrice`), mas não há botão; busca e filtros das listas de preço.

## Pedidos (`domains/orders`)

Estrutura: `api` (`ordersApi`, `cancellationRequestsApi`, `uploadsApi`), `hooks/useOrders.ts`, `types`, `schemas/orderSchema.ts`, `lib` (datas, status, conversão do formulário, travas), `components` (`BoloForm`, `CampoDeImagens`, `CancelamentoDialog`) e `pages`. Componentes de uso geral ficaram em `ui`: `ResumoDeValores`, `CampoDeBusca`/`CampoDeBuscaMulti` (select com busca no servidor que guarda o próprio termo, por isso pode se repetir em andares e bolos).

### Lista
Ordenada pela API por entrega mais próxima. Filtros no servidor: busca (cliente ou código), situação (`status[]`), tipo, entrega de/até e "só atrasados"; qualquer filtro volta à página 1. "Atrasado" vem de `late`.

### Formulário (novo e editar)
- **Cliente:** nome e telefone com DDD (10 ou 11 dígitos). O campo tem máscara (`(11) 98888-1111`, para no 11º dígito) e vai só com dígitos (`mascararTelefone`/`limparTelefone` em `ui/lib/formatadores.ts`).
- **Entrega ou retirada:** data de produção (`date`), data e hora (`datetime-local`, enviada com `-03:00`, o fuso do ateliê, sem passar pelo fuso do navegador). Entrega exige rua, número, bairro, cidade e ponto de referência (só o complemento é opcional); retirada envia o endereço vazio.
- **Bolos:** sem limite de negócio (teto técnico de 50 na API). Cada bolo: modelo (opcional; ao escolher, o formulário traz hoje decoração, blindagem e os padrões do primeiro andar quando em branco, se o usuário puder ler tipos de bolo), título, cores, dedicatória, imagem de referência, decoração (tipos, detalhes, imagens), blindagem, alergias e observações.
- **Andares:** de 1 a 3; o primeiro é a base. Cada um: forma, massa, camadas (1 a 3) e recheios — **1 camada = até 2; 2 ou 3 camadas = até 3; mínimo 1** (validado no formulário e na API). A regra "andar de cima não maior" (área da base) é da API.
- **Imagens:** ficam no formulário como arquivos e só são enviadas ao salvar (`POST /uploads` → `signed_id`); o pedido leva só o `signed_id`. Imagem descartada antes de salvar nunca chega à API. Editar: sem arquivo novo mantém a atual; "Remover a imagem atual" envia `remove_reference_image`. As imagens de decoração já salvas só são exibidas (o contrato não prevê removê-las).
- **Valores ao vivo** (só com `orders.view_prices`): `price_preview` com debounce, quando todo andar tem forma e recheio. Erro (ex.: valor global não configurado) aparece como aviso, sem bloquear a digitação.
- O `id` do bolo salvo vai no campo `itemId` do formulário, porque o `useFieldArray` sobrescreve a chave `id`.

### Editar e travas (B.7)
- Pedido `completed`, `canceled` ou `cancelation_in_progress` não abre o formulário.
- `lock_version` vai em toda edição. Em `409 stale_order` o front avisa e recarrega o pedido; o formulário reinicia com a versão nova (o usuário refaz a alteração).
- Por bolo, a tela desabilita o que a API recusaria (`field_locked`): depois que alguma camada saiu de `waiting_bake` — formas, massas, camadas, andares, blindagem, adicionar/remover bolo e a data de produção; depois de recheado — também os recheios; em `decorating`/`decorated` — modelo, cores, dedicatória, decoração e imagens. A API continua sendo a autoridade; a tela só evita o erro.

### Detalhe
Cliente, entrega/endereço, cada bolo com andares e recheios, valores (se a API mandou) e linha do tempo (`GET /orders/:id/events`). Ações: **Editar** (`orders.update`), **Solicitar cancelamento** (`orders.request_cancel`, atendente) e **Cancelar pedido** (`orders.cancel`, direto; descrição obrigatória nos dois). Pedido cancelado, concluído ou em análise não oferece essas ações.

### Solicitações de cancelamento
Lista filtrada por situação (pendentes por padrão) com o motivo, quem pediu e o destino de cada bolo (`outcome`). **Aprovar** (cancela o pedido) e **Negar** pedem confirmação.

## Fora desta entrega (B.10 do contrato)
Bolos disponíveis e reaproveitamento de pedido cancelado (F6). As dúvidas (F5) estão em [DUVIDAS.md](DUVIDAS.md). `original_order` já aparece no detalhe. O forno (F3) está em [FORNO.md](FORNO.md) e a entrega/retirada (F4) em [CONFEITARIA.md](CONFEITARIA.md).

## Testes
`pricing/test/PrecosPage.test.tsx` (valores, envio por linha, erro por linha, somente leitura), `orders/test/Pedidos.test.tsx` (lista, filtros, detalhe, cancelamento, solicitações), `orders/test/PedidoForm.test.tsx` (criar, retirada, validações, upload, valores ao vivo, editar com `lock_version`, travas, `stale_order`), `orders/test/orderSchema.test.ts` (limites de recheio e andares, endereço, telefone, datas), `ui/lib/dinheiro.test.ts`, `ui/lib/formatadores.test.ts` e os itens novos do `Sidebar.test.tsx`.


## Decorações do bolo

Contrato: `docs/API-decoracao.md` da API. O bolo deixa de ter `decoration_kinds`; tem uma **lista de decorações** (`order_item_decorations`).

- **Formulário:** "Com decoração" revela o `EditorDeDecoracoes`: por decoração, tipo (placa, topo 3D, pasta americana, pintura, glitter, pérolas, outro) e descrição obrigatória; adicionar (até 20) e remover. Pintura, glitter, pérolas e outro mostram o selo "Depende do bolo" (só ficam prontos com o glacê). O corpo leva `decorations: [{id?, kind, description}]`; `has_decoration` é derivado e **não** é mais enviado.
- **Travas (iguais às da API):** incluir vale até o bolo ficar finalizado; editar e remover as salvas travam a partir de `decorating`; a concluída nunca muda nem sai. O checkbox "Com decoração" não desmarca se alguma está travada.
- **Detalhe do pedido:** checklist por bolo ("Decorações (1/2 concluídas)", cada uma Pendente ou Concluída). O cancelamento fica desabilitado com bolo `decorating`, `iced` ou `decorated` (RN-26, `cancel_blocked`).
- **Rótulos:** Sendo glaçado, Glaçado, Finalizado. Linha do tempo: `decoration_status_changed` e `item_status_changed` automático.
- **Menu da lista** de pedidos não sabe a etapa dos bolos: o cancelamento lá continua habilitado e a API recusa (`cancel_blocked`).
### Autoria na linha do tempo e nas decorações

- Cada evento da linha do tempo do pedido mostra **quem fez** (`user.name`, da criação à entrega). Os eventos de camada dizem "Bolo 1 · Título: andar 2, camada 1 entrou no forno", e os de decoração "Decoração (Pérolas: Pérolas brancas) concluída ou reaberta" (`data` do evento; sem os dados cai no texto genérico). O texto vem de `lib/eventos.ts` e a lista é o `LinhaDoTempo` de `ui/`.
- O checklist de decorações do detalhe mostra "por {done_by.name}, data e hora" nas concluídas (`done_by` e `done_at` da API).
