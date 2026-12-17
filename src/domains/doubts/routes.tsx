/* eslint-disable react-refresh/only-export-components -- o domínio exporta suas rotas como elemento (composto em app/routes); as páginas são carregadas sob demanda */
import { lazy } from "react";
import { Route } from "react-router";
import { RequirePermission } from "@/domains/auth/components/RequirePermission";

const DuvidasPage = lazy(() => import("./pages/DuvidasPage").then((modulo) => ({ default: modulo.DuvidasPage })));

/** Dúvidas (`questions.index`): a lista e o chat aberto (`/duvidas/:chatId`) usam a mesma tela. */
export const doubtsRoutes = (
  <>
    <Route
      path="duvidas"
      element={
        <RequirePermission permission="questions.index">
          <DuvidasPage />
        </RequirePermission>
      }
    />
    <Route
      path="duvidas/:chatId"
      element={
        <RequirePermission permission="questions.index">
          <DuvidasPage />
        </RequirePermission>
      }
    />
  </>
);
