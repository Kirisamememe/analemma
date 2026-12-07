import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { PageContainer } from "@/components/shell/ui/page-container";
import { toLogInNotice } from "@/features/auth/logic/to-auth-notice";
import { logIn } from "@/features/auth/queries/log-in";

/** パスキーでログインする画面。 */
export const LoginPage = (): ReactNode => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { api, authenticator, gate } = useRouteContext({ from: "/login" });
  const { redirect } = useSearch({ from: "/login" });
  const failure = useFailureToast();

  const login = useMutation({
    mutationFn: async () =>
      gate.authenticate(async () => logIn({ api, authenticator })),
    onSuccess: ({ _tag }) => {
      const notice = toLogInNotice(_tag);

      if (notice !== undefined) {
        failure.show(t(notice.message));
      }

      if (_tag !== "LoggedIn") {
        return;
      }

      queryClient.clear();

      if (router.state.matches.some(({ routeId }) => routeId === "/login")) {
        router.history.push(redirect ?? "/");
      }
    },
    onError: () => {
      failure.show(t("login.failed"));
    },
  });

  return (
    <AppShell>
      <PageContainer width="narrow">
        <VStack gap={6}>
          <PageHeader
            description={t("login.description")}
            title={t("login.title")}
          />
          <Button
            pendingLabel={t("ui.pending")}
            isPending={login.isPending}
            onPress={() => {
              failure.close();
              login.mutate();
            }}
            tone="primary"
          >
            {t("login.submit")}
          </Button>
        </VStack>
      </PageContainer>
    </AppShell>
  );
};
