# Arquitetura do front (guia para agentes de desenvolvimento)

Extraído do front do CakeFlow para ser **replicado em outros projetos** com os mesmos padrões. Escrito para ser lido por agentes: regras objetivas, exemplos curtos, checklists. Onde aparecer `<app>`, `<dominio>`, `<Recurso>` e `<recurso>`, substitua pelo nome do novo projeto.

> Copie este arquivo para `docs/ARQUITETURA-FRONT.md` do novo projeto e referencie-o no `CLAUDE.md`/`AGENTS.md` (ver [§16](#16-como-tornar-isto-visível-aos-agentes)).

---

## 1. Stack

| Camada | Escolha |
|---|---|
| Build | Vite + `@vitejs/plugin-react` |
| UI | React 19 + TypeScript (strict-ish, `verbatimModuleSyntax`, `erasableSyntaxOnly`) |
| Estilo | Tailwind v4 (`@tailwindcss/vite`, tokens em `@theme`, `tw-animate-css`). **Sem `tailwind.config.js`** |
| Componentes base | Radix UI (primitivos) + `class-variance-authority` + `clsx` + `tailwind-merge` (padrão shadcn "new-york", `components.json` aponta para `src/ui`) |
| Ícones | `lucide-react` |
| Roteamento | React Router (modo declarativo, `<Routes>`), `React.lazy` por rota |
| Dados do servidor | TanStack Query v5 |
| HTTP | Axios (instância única) |
| Formulários | React Hook Form + Zod (`@hookform/resolvers/zod`) |
| Toast | Sonner, encapsulado |
| Testes | Vitest (jsdom) + React Testing Library + user-event + MSW |
| Lint | ESLint flat config + `typescript-eslint` + `react-hooks` + `react-refresh` + **regras de fronteira** |
| Idioma | Somente pt-BR, sem lib de i18n |

Scripts: `dev`, `build` (`tsc -b && vite build`), `lint`, `test` (`vitest run`), `test:watch`, `typecheck` (`tsc -b`).

Alias único: `@` → `src` (em `vite.config.ts` **e** `tsconfig.app.json` → `paths`). Imports entre camadas usam `@/...`; dentro do mesmo domínio usam caminho **relativo**.

---

## 2. Estrutura de pastas

```
src/
  main.tsx                 # createRoot + <App/> (importa index.css)
  index.css                # @import tailwind, tokens, base
  config/
    env.ts                 # ÚNICO ponto que lê import.meta.env (valida com Zod)
  app/                     # composição: providers, rotas, layouts. Sem regra de negócio
    App.tsx
    providers/             # AppProviders, QueryProvider, queryClient.ts
    routes/                # AppRoutes.tsx, ProtectedRoute.tsx
    layouts/               # AppLayout, AuthLayout, Sidebar, Topbar, navItems.ts
  domains/                 # um diretório por domínio de negócio (kebab-case)
    <dominio>/
      api/                 # chamadas HTTP + mapeadores payload↔modelo
      hooks/               # TanStack Query (useX, useCreateX...) + chaves de cache
      types/               # *Payload (API) e modelos do front
      schemas/             # schemas Zod dos formulários
      components/          # componentes do domínio (não exportados a outros domínios)
      pages/               # telas (uma por rota)
      lib/                 # funções puras do domínio (rótulos, datas, regras)
      test/                # fixtures e testes que não são de uma página/componente
      routes.tsx           # exporta as rotas do domínio como elemento
  services/
    http/                  # api.ts (axios), interceptors.ts, errors.ts, pagination.ts
  ui/                      # design system, sem conhecimento de negócio
    components/            # Button, Card, DataTable, Dialog, Formulario/, FormDialog/...
    design-system/         # tokens.css + variants.ts (ÚNICO lugar de estilo)
    confirm/               # ConfirmProvider + useConfirm()
    toast/                 # ToastProvider + toast.{success,error,warning,info}
    lib/                   # cn, dinheiro, formatadores, calendario, fold, useDebounce...
  test/                    # setup.ts, server.ts (MSW), renderWithProviders.tsx
docs/                      # um .md por funcionalidade/domínio + este arquivo
SPEC-DECISOES.md           # registro vivo de decisões (prevalece sobre o spec inicial)
```

Regras de nomeação:
- **Pastas**: minúsculas e kebab-case (`user-management`, `batter-types`). Nomes de pasta técnica sempre iguais: `api/ hooks/ components/ types/ schemas/ pages/ lib/ test/`.
- **Arquivos**: componente/página `PascalCase.tsx`; hook `useAlgo.ts`; api `algoApi.ts`; schema `algoSchema.ts`; tipos `algo.ts`.
- **Domínio grande** vira **subdomínios** (`catalog/cake-types`, `catalog/fillings`...), cada um com seu próprio `api/ hooks/ types/ schemas/ components|pages/ test/`. O que é realmente comum vai para `catalog/shared/`. **Sem abstrações genéricas** antecipadas.
- **Sem barrels** (`index.ts`). Importe direto do arquivo (`@/ui/components/Button`). Exceções raras: fronteira pública de `ui/toast`.

---

## 3. Fronteiras de camadas (impostas por ESLint)

```
app ──▶ domains ──▶ ui
          └───────▶ services
```

| Camada | Pode importar | NÃO pode importar |
|---|---|---|
| `ui/` | só a si mesma e libs | `app`, `domains`, `services` |
| `services/` | só a si mesma e libs | `app`, `domains`, `ui` |
| `domains/` | `ui`, `services`, `config`, outros domínios (**só `api/`, `hooks/`, `types/`, `lib/`**) | `app`, `components/` e `pages/` de outro domínio |
| `app/` | tudo | — |

Exceção deliberada (documente cada uma): `domains/auth/components/RequirePermission` pode ser importado por qualquer domínio (infraestrutura de autenticação usada nas rotas).

Implementação em `eslint.config.js` via `no-restricted-imports` por camada:

```js
const layer = (name, forbidden, message) => ({
  files: [`src/${name}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: forbidden.map((group) => ({
        group: Array.isArray(group) ? group : [group], // lista = padrão + exceções "!"
        message,
      })),
    }],
  },
})

layer('ui',       ['@/app/**', '@/domains/**', '@/services/**'], 'ui/ não conhece app, domínios nem services.'),
layer('services', ['@/app/**', '@/domains/**', '@/ui/**'],       'services/ não importa app, domínios nem ui.'),
layer('domains',  ['@/app/**',
                   ['@/domains/*/components/**', '!@/domains/auth/components/RequirePermission'],
                   '@/domains/*/pages/**'],
  'Domínios não importam app; entre domínios, só api/hooks/types.'),
```

Como as camadas inferiores não conhecem as superiores, a comunicação "para cima" usa **registro de callback**: `services/http/interceptors.ts` expõe `setUnauthorizedHandler(fn)` e `setAccessTokenGetter(fn)`; o `AuthProvider` (domínio) os registra. O service nunca importa React nem `ui`.

---

## 4. Configuração e ambiente

- Um único `.env` na raiz; `.env.example` versionado; `.env` no `.gitignore`.
- `src/config/env.ts` valida com Zod e **lança erro na carga** se inválido. Ninguém mais lê `import.meta.env`.

```ts
const envSchema = z.object({ VITE_API_URL: z.url("VITE_API_URL deve ser uma URL válida") });
const parsed = envSchema.safeParse(import.meta.env);
if (!parsed.success) throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(parsed.error)}`);
export const env = parsed.data;
```

- Vitest injeta `env: { VITE_API_URL: 'http://localhost:3000' }` no `vite.config.ts` (`test.env`).

---

## 5. Camada HTTP (`services/http`)

- `api.ts`: **uma** instância Axios (`baseURL: env.VITE_API_URL`, `timeout: 15000`). **Não fixar `Content-Type`**: Axios põe JSON para objetos e o boundary correto para `FormData`.
- `interceptors.ts`:
  - request: injeta `Authorization: Bearer <token>` via getter registrado (`setAccessTokenGetter`).
  - response: converte todo erro em `ApiError` (`normalizeError`); em `401` chama o handler registrado, **exceto** quando a request passa `skipUnauthorizedHandler: true` (login, `/me`, convite, definir senha).
  - O módulo `axios` é aumentado (`declare module "axios"`) para tipar `skipUnauthorizedHandler`.
- `errors.ts`: `ApiError { status | null, data, code, apiCode, isNetworkError }`. Extrai mensagem de `message|detail|error|errors` (lista ou por campo, estilo Rails). Mensagens de rede/timeout/padrão em pt-BR. **Erro de rede ⇒ `status === null`**.
- `pagination.ts`: contrato `{ data: T[], meta: { page, limit, count, pages } }` → `Paginated<T>`, `PageMeta`, `PageParams`, `mapPaginated(resposta, fn)`, `buscarTodas(fetcher)` (percorre páginas, para selects).
- Arrays em query string: usar `paramsSerializer` com `indexes: false` (`status[]=a&status[]=b`) quando o backend for Rails.

---

## 6. Padrão de um domínio (receita)

Cada domínio segue **sempre** este fluxo: `types → api → hooks → schemas → components/pages → routes → test`.

### 6.1 `types/<recurso>.ts` — dois modelos por recurso

```ts
/** `*Payload` = JSON da API (inglês, snake_case). O resto é o que o front usa (camelCase). */
export interface UserPayload { id: number; name: string; last_name: string; email: string; created_at: string; roles: {id:number;name:string}[] }
export interface User        { id: number; name: string; lastName: string; email: string; createdAt: string; roles: {id:number;name:string}[] }
export interface UserInput   { name: string; lastName: string; email: string; roleIds: number[] }
```

Tipos da API são **manuais** por domínio (sem codegen). O contrato é isolado em `types/` + `api/`.

### 6.2 `api/<recurso>Api.ts` — objeto com funções, mapeia payload↔modelo

```ts
function paraUser(p: UserPayload): User { return { id: p.id, name: p.name, lastName: p.last_name, /*...*/ }; }
function paraCorpo(i: UserInput) { return { user: { name: i.name, last_name: i.lastName, role_ids: i.roleIds } }; } // Rails: corpo aninhado

export const usersApi = {
  list:   async (params?: PageParams): Promise<Paginated<User>> => {
    const { data } = await api.get<Paginated<UserPayload>>("/users", { params });
    return mapPaginated(data, paraUser);
  },
  get:    async (id: number) => paraUser((await api.get<UserPayload>(`/users/${id}`)).data),
  create: async (i: UserInput) => paraUser((await api.post<UserPayload>("/users", paraCorpo(i))).data),
  update: async (id: number, i: UserInput) => paraUser((await api.patch<UserPayload>(`/users/${id}`, paraCorpo(i))).data),
  remove: async (id: number): Promise<void> => { await api.delete(`/users/${id}`); },
};
```

Regras: a API **nunca** é chamada de componente; só `api/` importa `services/http/api`. Conversão snake_case↔camelCase acontece **só aqui**. Nomes de campos que trafegam na API ficam em inglês; textos de tela em pt-BR.

### 6.3 `hooks/` — TanStack Query + chaves hierárquicas

```ts
// keys.ts
export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (p?: PageParams) => [...userKeys.lists(), p ?? {}] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: number) => [...userKeys.details(), id] as const,
};

// useUsers.ts
export function useUsers(params?: PageParams) {
  return useQuery({ queryKey: userKeys.list(params), queryFn: () => usersApi.list(params), placeholderData: keepPreviousData });
}
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UserInput) => usersApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: userKeys.all }),
  });
}
```

- Todo `useQuery` de listagem usa `placeholderData: keepPreviousData`.
- Toda mutation invalida a **raiz** da chave do recurso. Quando recursos se referenciam (catálogo), invalida a raiz do domínio (`CATALOG_KEY`).
- Seletores com busca: `GET /<recurso>/options?search=` → `{ data: [{ value, label, hint }] }`, hook `useXOptions(termo)`, `useDebounce(busca, 300)` na tela.
- Hooks de estado de tela reutilizável (ex.: `useListagem`: `page`, `busca` com debounce, `situacao`; qualquer filtro volta à página 1) ficam em `hooks/` ou `shared/hooks/`.
- Outros domínios podem importar `hooks/` e `api/` (ex.: `ORDERS_KEY` para invalidar pedidos).

### 6.4 `schemas/` — Zod, só para formulários

```ts
export const userSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  email: z.string().trim().min(1, "Informe o e-mail.").pipe(z.email("Informe um e-mail válido.")),
  roleIds: z.array(z.number()).min(1, "Selecione ao menos um cargo."),
});
export type UserFormData = z.infer<typeof userSchema>;
```

Mensagens em pt-BR, frases completas com ponto final. Campos do form em camelCase; ids de select em **número** (ver §8.4).

### 6.5 `pages/` e `components/`

- Página = orquestra: lê hooks, estado local de tela (`page`, diálogo aberto), `useAuth().can(...)`, `useConfirm()`, monta `PageShell > PageHeader > Card > DataTable + Pagination`.
- Estado do diálogo como união: `type Dialogo = { user?: User } | undefined` (`undefined` fechado, `{}` criar, `{user}` editar).
- Erro de carga: `<Alert tone="danger">` com botão "Tentar novamente" (`refetch`). Vazio: `EmptyState`. Carregando: `LoadingState`.
- Exclusão: `await confirm({ titulo, descricao, confirmar: "Excluir", tom: "danger" })` → `mutate` → `toast.success`. Ao apagar o único item da última página, voltar uma página.
- Ações da linha em `Dropdown`; botões exibidos conforme `can("recurso.acao")`.
- Formulário em modal: componente `XFormDialog` que usa `FormDialog` + `Formulario`, **só é montado enquanto aberto** (o form nasce com os valores certos).
- Formulário em tela cheia: `XFormPage` (rotas `novo` e `:id`/`:id/editar`).

### 6.6 `routes.tsx` — o domínio exporta suas rotas

```tsx
/* eslint-disable react-refresh/only-export-components -- o domínio exporta suas rotas como elemento */
const UsersPage = lazy(() => import("./pages/UsersPage").then((m) => ({ default: m.UsersPage })));

export const userManagementRoutes = (
  <>
    <Route path="administracao/usuarios" element={
      <RequirePermission permission="users.index"><UsersPage /></RequirePermission>
    } />
  </>
);
```

- Exporta `const <dominio>Routes` (fragmento de `<Route>`), páginas sempre `lazy`, **toda rota embrulhada em `RequirePermission`**.
- `app/routes/AppRoutes.tsx` só compõe: `<Suspense fallback={<LoadingState/>}><Routes>` com rotas públicas sob `AuthLayout`, e autenticadas sob `ProtectedRoute > AppLayout`, incluindo `{userManagementRoutes}` etc. e um `path="*"` "Em construção".

### 6.7 `lib/` — funções puras do domínio

Rótulos de status, formatação de datas, regras de cálculo. Sem React, sem HTTP. Testáveis diretamente. Estados de domínio (cores de status) vivem aqui/nos componentes do domínio e aplicam tokens via `className`; `ui/Badge` só tem tons genéricos.

---

## 7. Providers e composição (`app/`)

Ordem em `AppProviders` (de fora para dentro):

```
QueryProvider → ToastProvider → ConfirmProvider → BrowserRouter → AuthProvider → {children}
```

`queryClient.ts`:
- `staleTime: 30_000`, `refetchOnWindowFocus: false`.
- `retry` de queries: não repete `ApiError` com status 4xx; até 2 tentativas para o resto. Mutations: `retry: false`.
- **Toast global de erro** em `MutationCache.onError` (`toast.error(error.message)`), desligável por mutation com `meta: { silenciarToast: true }` (tipado via `declare module "@tanstack/react-query" { interface Register { mutationMeta: ... } }`). Use `silenciarToast` quando a tela trata a falha (ex.: 409 de concorrência).

`QueryProvider` cria o client em `useState(createQueryClient)`.

---

## 8. UI / Design system (`src/ui`)

### 8.1 Princípios
- **Estilo centralizado**: `ui/design-system/tokens.css` (tokens em `@theme`) e `variants.ts` (cva: `buttonVariants`, `controlBase`, `controlHeight`, `badgeVariants`). Componentes **apenas consomem**; para trocar o visual, troque só esses dois arquivos.
- Componentes usam **papéis semânticos** (`bg-primary`, `text-on-surface`, `border-outline-variant`, `shadow-warm`, `text-body-md`, `text-label-lg`), **nunca cores cruas**.
- Componentes são **presentacionais**: sem regra de negócio, sem HTTP, sem conhecer domínios.
- Props via `ComponentProps<"button">` (React 19: `ref` é prop normal), classes mescladas com `cn(base, className)`, `...props` repassado.
- Acessibilidade: `aria-label` obrigatório em botões só-ícone e em `<Formulario label=...>`; ids `-hint`/`-erro` ligados por `aria-describedby`.
- Compound components (`Dropdown.Trigger/Content/Option`, `FormDialog`, `Formulario.Input`...) têm `/* eslint-disable react-refresh/only-export-components */` justificado.

### 8.2 `cn()` e tailwind-merge
`ui/lib/cn.ts` usa `extendTailwindMerge` declarando tamanhos de fonte (`text-body-md`, `text-label-md`, ...) e sombras (`warm/lift/modal`) do design. **Ao criar token novo de fonte ou sombra, acrescente-o em `cn.ts`**, ou o merge descarta a classe. Não usar `bg-[url(...)]` dentro de `cn()` (confundido com cor).

### 8.3 Catálogo de componentes (`ui/components`)
Alert, Avatar, Badge, Button, Card, Checkbox, Chip, ColorInput, Combobox, ComboboxMulti, DataTable, DatePicker, Dialog, DropdownMenu, `dropdown/Dropdown`, EmptyState, Field, FilterBar, Form, Input, Label, LimitSelect, LoadingState, PageHeader, PageShell, Pagination, PasswordInput, ResumoDeValores, Select, SelectNativo, Tabs, Textarea, Toggle, Tooltip, `form-dialog/FormDialog`, `formulario/Formulario` (+ Input, Select, SelectMulti, Combobox, ComboboxMulti, DatePicker, Checkbox, RadioBox, Textarea, Toggle, Password).

Antes de criar um componente novo, procure aqui. Componente de uso geral que nasceu num domínio **sobe para `ui/`**.

### 8.4 Valores de seletores: texto no DOM, número na API
Todos os seletores aceitam `value: string | number` e **devolvem o valor no tipo original da opção** (genéricos em `V`). O form guarda e envia ids como número, sem `String()/Number()` espalhados. Helpers em `ui/lib/valorDeOpcao.ts` (`paraTexto`, `mesmoValor`, `deTexto`). Opção vazia é `value: ""`.

### 8.5 Formulários — `Formulario`
- `<Formulario form={form} label="..." onSubmit={...}>` provê `FormProvider`, `noValidate`, e campos filhos (`Formulario.Input`, `.Select`, `.Combobox`...) ligados ao RHF por contexto, todos sobre `Field` (label, hint, erro).
- `Formulario.Input` aceita `mascara` (telefone, moeda). Dinheiro: centavos na API ↔ reais na tela (`ui/lib/dinheiro.ts`).
- Combobox com `onSearch` = busca no servidor (o componente não filtra localmente); lembra rótulos já escolhidos; para valor inicial passe `selectedOption(s)`.
- `FormDialog` centraliza a proteção contra descarte (Cancelar, ×, Esc, clique fora → confirmação se `isDirty`). Passe `isSubmitting={form.formState.isSubmitting}`.

### 8.6 Tabelas e paginação
- `DataTable<T>` próprio (sem TanStack Table): `columns: DataTableColumn<T>[]` com `key`, `header`, `render`, `sortAccessor`, `alinhamento`, `prioridade` ("alta|media|baixa" para colunas responsivas). Ordenação client-side **só da página atual**; filtro, paginação e ordenação reais são do backend.
- `Pagination` vai **dentro do `Card`** da tabela; props `page, limit, count, pages?, onPageChange, onLimitChange?, rotulo?`.

### 8.7 Toast e confirmação
- `toast.success|error|warning|info` de `@/ui/toast/toast` (domínios nunca importam `sonner`).
- `const confirm = useConfirm(); await confirm({ titulo, descricao, confirmar, cancelar, tom: "danger" | "primary" })` → `Promise<boolean>`. Exige `ConfirmProvider` na raiz (e nos testes).

### 8.8 Utilitários `ui/lib`
`cn`, `dinheiro` (BRL), `formatadores` (telefone, `apenasDigitos`), `calendario` (datas pt-BR), `fold` (remove acentos + minúsculas, para busca), `useDebounce`, `valorDeOpcao`, `iniciais`, `imagem`, `popupOverflow`. Funções puras com teste ao lado (`*.test.ts`).

### 8.9 Layout
- `AppLayout` (Sidebar + Topbar + `<Outlet/>`), `AuthLayout` (telas públicas), `PageShell` + `PageHeader(title, description, actions)` em toda página.
- Sidebar responsiva: 256px desktop, 72px tablet, drawer no celular.
- `app/layouts/navItems.ts` define a navegação: `NavItem { to, label, icon, end?, permission?: string | string[] }` e `NavGroup { label, icon, children }`. `filtrarPorPermissao(entradas, can)` esconde itens sem permissão e grupos sem filhos visíveis. **Novo módulo = novo item aqui + rota no domínio.**

---

## 9. Autenticação e permissões (`domains/auth`)

- `AuthProvider`, `useAuth`, telas de login/definir senha, `RequirePermission` ficam **em `domains/auth/`** (domínios não podem importar `app/`). `app/` só compõe (`ProtectedRoute`).
- `useAuth()` → `{ status ("carregando"|...), usuario, can(permissao), login, logout }`. `can("recurso.acao")` **só controla a UI**; a autorização real é do servidor.
- Permissões no formato `recurso.acao` (`users.index`, `orders.create`...). Ações padrão: `index/read/create/update/delete` + específicas.
- Sessão: token e cópia do usuário em `localStorage` (`<app>.accessToken`, `<app>.user`) isolados em `storage/tokenStorage.ts` e `storage/usuarioStorage.ts` (trocar por cookie HttpOnly mexe só nesses arquivos). Com token, mostra a UI com a cópia e revalida em `GET /me`; 401/403 no `/me` encerra a sessão; falha de rede mantém e avisa por toast. Logout sincroniza entre abas (evento `storage`).
- 401 global: interceptor → handler registrado pelo `AuthProvider` (limpa sessão e cache, toast).
- `ProtectedRoute`: `carregando` → `LoadingState`; sem usuário → `<Navigate to="/login" state={{ from }}>`.
- Contexto separado do provider: `hooks/authContext.ts` (evita problemas do `react-refresh`).

---

## 10. Concorrência e erros de API (convenções)

- Edição otimista com `lock_version`; `409 stale_*` → aviso + recarrega o dado. Transições de estado enviam `from`; `409` recarrega.
- Mutations cujo erro é tratado na tela passam `meta: { silenciarToast: true }`.
- `ApiError.apiCode` lê o `code` do corpo (distinto do `code` do Axios).
- Upload: `POST /uploads` ao salvar; a entidade leva só o `signed_id`.
- Datas com fuso fixo do negócio (ex.: `-03:00`); "hoje" vem da API quando possível.

---

## 11. Testes

- **Vitest + jsdom + RTL + user-event + MSW**. Config em `vite.config.ts`: `environment: 'jsdom'`, `setupFiles: ['./src/test/setup.ts']`, `css: false`, `testTimeout: 20000`, `env.VITE_API_URL`.
- `src/test/setup.ts`: `@testing-library/jest-dom/vitest`, `configure({ asyncUtilTimeout: 4000 })`, `server.listen({ onUnhandledFrame: 'error' })` (**request sem handler falha o teste**), `cleanup` + `server.resetHandlers()` após cada teste.
- `src/test/server.ts`: `export const server = setupServer()`. Cada teste registra os handlers que precisa (`server.use(http.get(...))`).
- Helpers: `test/renderWithProviders.tsx` (providers de UI) e `domains/auth/test/renderAuth.tsx` (QueryClient sem retry + AuthProvider + MemoryRouter) para testar páginas.
- Fixtures por domínio em `domains/<x>/test/fixtures.ts` (payloads no formato da API); `sessao.ts` para logar com permissões.
- **Onde ficam os testes**: ao lado do arquivo (`Button.test.tsx`, `Sidebar.test.tsx`) para `ui/` e `app/`; em `domains/<x>/test/` ou ao lado de `pages/` para telas. Funções puras de `lib/` e `schemas/` têm teste unitário.
- Padrão de teste de página: monta uma "API em memória" com MSW (lista paginada, registra `chamadas` para asserir corpo/consulta), renderiza com `renderAuth` + `Routes`, interage como usuário, assere pelo que o usuário vê/rotula.

---

## 12. Documentação viva

- `SPEC-DECISOES.md` na raiz: tabela de decisões, fronteiras, contratos de API por domínio, pendências. **Prevalece sobre o spec inicial.** Atualize ao decidir algo estrutural.
- `docs/<FUNCIONALIDADE>.md`: um por domínio/tela (rota, permissões por parte da tela, estrutura de arquivos, regras de negócio, o que ficou fora do contrato). O resumo vai no `SPEC-DECISOES.md` com link.
- Comentários de código: JSDoc curto explicando o **porquê** (regra de negócio, armadilha), em pt-BR. Sem comentário que repete o código.

---

## 13. Checklist: criar um novo domínio

1. `src/domains/<dominio>/` com `types/ api/ hooks/ schemas/ pages/ components/ test/ routes.tsx`.
2. `types`: `*Payload` (API) + modelo + `*Input`.
3. `api/<x>Api.ts`: funções + mapeadores `paraX` / `paraCorpo`.
4. `hooks/`: chaves (`xKeys`), `useX`, `useCreateX`, `useUpdateX`, `useDeleteX` (invalidação pela raiz).
5. `schemas/`: Zod com mensagens pt-BR.
6. `pages/` (+ `components/` se houver diálogo/forms): `PageShell`/`PageHeader`, `DataTable`, `Pagination`, `confirm`, `toast`, `can(...)`.
7. `routes.tsx`: rotas `lazy` com `RequirePermission`; compor em `app/routes/AppRoutes.tsx`.
8. `app/layouts/navItems.ts`: item com `permission`.
9. `test/`: fixtures + testes de página/schema/lib com MSW.
10. `docs/<X>.md` + resumo em `SPEC-DECISOES.md`.
11. `npm run lint && npm run typecheck && npm test` verdes.

## 14. Checklist: criar um componente de UI

1. Procurar em `ui/components` antes.
2. Props estendem `ComponentProps<"el">`; `className` mesclado com `cn`.
3. Variantes novas vão para `design-system/variants.ts` (cva); cores só por tokens.
4. Token de fonte/sombra novo → `cn.ts` + `tokens.css`.
5. Sem import de `app/`, `domains/`, `services/`.
6. Acessível (labels, `aria-*`, foco visível) e com teste ao lado quando tiver comportamento.

## 15. Proibido / anti-padrões

- Ler `import.meta.env` fora de `config/env.ts`.
- Chamar Axios/`fetch` fora de `domains/*/api/` (ou `services/`).
- Converter snake_case↔camelCase fora de `api/`.
- Importar `components/` ou `pages/` de outro domínio; importar `app/` em domínio; importar `sonner` direto.
- Barrels (`index.ts`).
- Cores cruas ou estilo próprio de componente fora do design system.
- `String()/Number()` espalhados para ids de select (ver §8.4).
- Filtrar/ordenar lista paginada no cliente fingindo ser global.
- Rota sem `RequirePermission`; botão sensível sem `can(...)`.
- Lógica de negócio dentro de `ui/`.
- Abstração genérica antes de haver 2+ usos reais.

## 16. Como tornar isto visível aos agentes

1. Copie este arquivo para `docs/ARQUITETURA-FRONT.md` do novo projeto.
2. Crie/atualize `CLAUDE.md` (ou `AGENTS.md`) na raiz com um trecho como:

```md
## Arquitetura
Leia `docs/ARQUITETURA-FRONT.md` antes de criar ou alterar código. Resumo das regras:
- Camadas: app → domains → ui; domains → services. Impostas por ESLint (`npm run lint`).
- Cada domínio: types → api → hooks → schemas → pages/components → routes → test.
- Sem barrels; imports `@/` entre camadas, relativos dentro do domínio.
- Estilo só via `ui/design-system` (tokens + cva). Textos de tela em pt-BR; campos da API em inglês.
- Decisões estruturais novas: registrar em `SPEC-DECISOES.md`.
Antes de concluir: `npm run lint && npm run typecheck && npm test`.
```

3. Replique também: `eslint.config.js` (regras de fronteira), `vite.config.ts` (alias `@` + bloco `test`), `tsconfig.app.json` (`paths`), `components.json`, `src/test/*`, `src/services/http/*`, `src/config/env.ts`, `src/app/providers/*`, `src/ui/{design-system,lib,confirm,toast}` e os componentes de `ui/components` necessários.
4. Troque só o que é do produto: nome do storage (`<app>.accessToken`), `tokens.css` (visual), `navItems.ts`, domínios.
