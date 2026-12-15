/* eslint-disable react-refresh/only-export-components -- o domínio exporta suas rotas como elemento (composto em app/routes); as páginas são carregadas sob demanda */
import { lazy } from "react";
import { Route } from "react-router";
import { RequirePermission } from "@/domains/auth/components/RequirePermission";

const ListaDoConfeiteiroPage = lazy(() =>
  import("./pages/ListaDoConfeiteiroPage").then((m) => ({ default: m.ListaDoConfeiteiroPage })),
);
const DecoracaoPage = lazy(() => import("./pages/DecoracaoPage").then((m) => ({ default: m.DecoracaoPage })));

/** Lista do confeiteiro (`decorate_list.index`) e lista de decoração (`decoration_list.index`). */
export const pastryRoutes = (
  <>
    <Route
      path="lista-do-confeiteiro"
      element={
        <RequirePermission permission="decorate_list.index">
          <ListaDoConfeiteiroPage />
        </RequirePermission>
      }
    />
    <Route
      path="decoracao"
      element={
        <RequirePermission permission="decoration_list.index">
          <DecoracaoPage />
        </RequirePermission>
      }
    />
  </>
);
