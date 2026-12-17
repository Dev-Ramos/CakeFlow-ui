/* eslint-disable react-refresh/only-export-components -- o domínio exporta suas rotas como elemento (composto em app/routes); as páginas são carregadas sob demanda */
import { lazy } from "react";
import { Route } from "react-router";

const NotificacoesPage = lazy(() =>
  import("./pages/NotificacoesPage").then((modulo) => ({ default: modulo.NotificacoesPage })),
);

/** Todas as notificações do próprio usuário: qualquer pessoa logada, sem permissão específica. */
export const notificationsRoutes = <Route path="notificacoes" element={<NotificacoesPage />} />;
