# Catálogo (front)

Menu **Catálogo** ▸ **Componentes** (abas Formas, Massas, Recheios), **Fichas técnicas** e **Tipos de bolo**. Contrato da API: `docs/API-componentes.md` do repositório da API. Código em `src/domains/catalog`.

> **Preços:** formas e recheios só podem ser ativados depois de ter preço, definido em **Preços e acréscimos** (Administração; ver [PEDIDOS-E-PRECOS.md](PEDIDOS-E-PRECOS.md)). Até lá o alternador "Ativo" fica travado. Massas e tipos de bolo não dependem disso.

## Rotas, menu e permissões

| Rota | Tela | Permissão da rota | Aparece no menu com |
|---|---|---|---|
| `/catalogo/componentes` (`?aba=formas\|massas\|recheios`) | Componentes | qualquer um dos três `index` | `pan_specs.index`, `batter_types.index` ou `fillings.index` |
| `/catalogo/fichas-tecnicas` | Lista | `technical_sheets.index` | `technical_sheets.index` |
| `/catalogo/fichas-tecnicas/nova` | Criar | `technical_sheets.create` | — |
| `/catalogo/fichas-tecnicas/:id` | Editar | `technical_sheets.update` | — |
| `/catalogo/tipos-de-bolo` | Lista | `cake_types.index` | `cake_types.index` |
| `/catalogo/tipos-de-bolo/novo` | Criar | `cake_types.create` | — |
| `/catalogo/tipos-de-bolo/:id` | Editar | `cake_types.update` | — |

- O grupo **Catálogo** só aparece se algum filho aparecer. `NavItem.permission` e `RequirePermission` aceitam uma lista ("basta ter uma").
- Em Componentes, cada aba aparece só com o `index` do recurso. Botão Novo exige `.create`; Editar, `.update`; Excluir, `.delete`. Sem `update`/`delete`, a coluna de ações some (modo somente leitura).
- Editar ficha/tipo carrega `GET /:id` (precisa de `.read`).

## Estrutura

Cada subdomínio tem as suas pastas (`api`, `components`, `hooks`, `pages`, `schemas`, `types`, `test`), com os próprios tipos, interfaces e requisições. Não há fábrica de API nem hooks genéricos: cada recurso escreve as suas chamadas e os seus hooks de forma explícita.

```
src/domains/catalog/
├─ routes.tsx                      rotas do Catálogo (cada uma com a sua permissão)
├─ pages/ComponentesPage.tsx       abas Formas, Massas e Recheios (usa as três abas abaixo)
├─ shared/                         só o que as telas realmente repartem
│  ├─ api/opcoes.ts                buscarOpcoes(): GET <recurso>/options?search=
│  ├─ components/                  ListaDoCatalogo (filtros, tabela, rodapé), AcoesDaLinha
│  ├─ hooks/                       useListagem (página, busca, situação), catalogKey
│  ├─ schemas/campos.ts            números em texto, ids de select
│  └─ types/catalog.ts             ListParams, Opcao
├─ batter-types/                   Massas
│  ├─ api/batterTypesApi.ts   hooks/useBatterTypes.ts   schemas/batterTypeSchema.ts
│  ├─ types/batterType.ts     components/{MassasTab,MassaDialog}.tsx   test/
├─ fillings/                       Recheios (mesma estrutura: fillingsApi, useFillings, RecheiosTab, RecheioDialog)
├─ pan-specs/                      Formas (panSpecsApi, usePanSpecs, FormasTab, FormaDialog)
├─ technical-sheets/               Fichas técnicas (technicalSheetsApi, useTechnicalSheets, pages/{FichasTecnicasPage,FichaTecnicaFormPage})
└─ cake-types/                     Tipos de bolo (cakeTypesApi, useCakeTypes, components/ImagemDoTipo, pages/{TiposDeBoloPage,TipoDeBoloFormPage})
```

- Um subdomínio pode usar `hooks` de outro (ex.: fichas e tipos de bolo usam `usePanSpecOptions`, `useBatterTypeOptions` e `useFillingOptions` para os selects).
- Todas as chaves de cache começam em `["catalog", ...]` e **toda mutação invalida a raiz `catalog`**, porque os recursos se referenciam (fichas e tipos de bolo mostram nomes de formas, massas e recheios).
- `ui/components/Tabs.tsx` é o componente de abas acessíveis (fica em `ui/`, fora do domínio).

## Convenções da API aplicadas

- **Listas:** `{ data, meta }` com `page`, `limit` (10), `search` (parte do nome, no servidor) e `active=true|false`. A busca usa debounce de 300 ms e qualquer filtro volta à página 1. Fichas filtram por `pan_spec_id`/`batter_type_id`; tipos de bolo por `requires_decoration`.
- **Selects:** `GET /<recurso>/options?search=` (só itens ativos), busca com digitação, sem carregar a lista inteira. O que já está escolhido continua visível mesmo fora da lista (`selectedOption(s)`), e um item que ficou **inativo** aparece marcado "(inativo)".
- **Excluir × inativar:** `DELETE` de item em uso responde 409 `in_use`; a mensagem da API sai no toast e a lista não muda. Inativar é pelo alternador "Ativo" do modal.
- **Nome único:** repetido = 422; a mensagem da API sai no toast.

## Componentes (abas)

- **Massas** (`/batter_types`): nome, descrição, ativo. Nascem ativas; sem preço.
- **Recheios** (`/fillings`): nome, descrição, ativo. Nascem **inativos**; a lista mostra "Definido"/"Sem preço" (`priced`) e o alternador "Ativo" fica **travado** até haver preço (dica: "Defina o preço em Preços e acréscimos"). O valor nunca aparece no catálogo.
- **Formas** (`/pan_specs`): nome, formato (`round`/`rectangular`/`square`), medidas do formato escolhido (diâmetro; comprimento e largura; lado), altura (> 0), porções (inteiro ≥ 1, opcional), ativa. Só as medidas do formato escolhido são enviadas; as demais vão `null`. A lista usa `dimensions_label`. Mesma regra de ativação por preço dos recheios.

## Fichas técnicas

- Única por (forma, massa). No formulário, forma e massa são buscas no servidor e **travam na edição** (para outra combinação, crie outra ficha).
- Campos: massa em g (> 0), temperatura e tempo de forno (opcionais, > 0), observações e lista de ingredientes (`name`, `quantity` > 0, `unit` com sugestões g, kg, ml, l, un; texto livre até 20 caracteres).
- **Atualizar substitui a lista inteira**: o PATCH sempre envia todos os ingredientes que estão na tela.
- Campos numéricos ficam como texto no formulário e viram número ao enviar (aceita vírgula decimal).

## Tipos de bolo

- Campos: nome, descrição, imagem, forma/massa padrão (opcionais, busca no servidor), recheios padrão (até 10), exige decoração (`requires_decoration`), exige reforço, ativo (padrão ligado). Não há formato nem altura próprios (vêm da forma padrão) e não há preço.
- **Envio em `multipart/form-data`** (`FormData`): `cake_type[name]`, `…[description]`, `…[default_pan_spec_id]`, `…[default_batter_type_id]`, `…[default_filling_ids][]`, `…[requires_decoration]`, `…[requires_reinforcement]`, `…[active]`, `…[image]` (arquivo) ou `…[remove_image]=true`. Escolhas vazias vão como `""` (a API limpa); sem recheios vai um `default_filling_ids[]` em branco, senão o Rails não receberia a chave e não limparia a lista.
- **Imagem:** JPG, PNG ou WebP até 5 MB, validada no front (`ui/lib/imagem.ts`, a mesma regra da foto de perfil); prévia local; "Remover imagem" marca a remoção para o salvar e "Manter imagem atual" desfaz.

## Testes

Testes ao lado de cada subdomínio: `batter-types/test/MassasTab.test.tsx` (busca com debounce, filtros, criar/editar/excluir, 409), `fillings/test/RecheiosTab.test.tsx` (travamento do "Ativo" sem preço), `pan-specs/test/FormasTab.test.tsx` (formatos e medidas), `technical-sheets/test/FichasTecnicas.test.tsx` (lista, filtro, criar com ingredientes, editar com lista completa) e `cake-types/test/TiposDeBolo.test.tsx` (lista, filtro, corpo multipart, remoção de imagem); `pages/ComponentesPage.test.tsx` cobre as abas. Fora do domínio: `Tabs`, `Sidebar` e `RequirePermission` (lista de permissões). No jsdom o corpo multipart é lido bruto (o `formData()` do MSW não aceita o `File` do jsdom).
