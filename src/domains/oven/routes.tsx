/* eslint-disable react-refresh/only-export-components -- o domínio exporta suas rotas como elemento (composto em app/routes); as páginas são carregadas sob demanda */
import { lazy } from "react";
import { Route } from "react-router";
import { RequirePermission } from "@/domains/auth/components/RequirePermission";

const FilaDoFornoPage = lazy(() =>
  import("./pages/FilaDoFornoPage").then((m) => ({ default: m.FilaDoFornoPage })),
);

/** Fila do forno: exige `bake_list.index` (o painel do forno, `oven.view`, aparece dentro). */
export const ovenRoutes = (
  <Route
    path="fila-do-forno"
    element={
      <RequirePermission permission="bake_list.index">
        <FilaDoFornoPage />
      </RequirePermission>
    }
  />
);
