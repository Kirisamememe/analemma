import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Navigate,
  useLocation,
  useRouteContext,
  useRouter,
} from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";
import { Notice } from "@analemma/ui/primitives/notice";
import { useToast } from "@analemma/ui/primitives/overlays";

import { EnrollForm } from "./enroll-form";

import { toastId } from "@/components/logic/toast-id";
import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { PageContainer } from "@/components/shell/ui/page-container";
import { readEnrollmentToken } from "@/features/auth/logic/read-enrollment-token";
import { toEnrollNotice } from "@/features/auth/logic/to-auth-notice";
import { type EnrollInput, enroll } from "@/features/auth/queries/enroll";

const FAILURE_TOAST_ID = toastId("enroll");

/** 登録用 URL から、最初のパスキーを登録する画面。 */
export const EnrollPage = (): ReactNode => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { api, authenticator, gate } = useRouteContext({ from: "/enroll" });
  const hash = useLocation({ select: (location) => location.hash });

  const [opened, setOpened] = useState(() => ({
    hash,
    token: readEnrollmentToken(hash),
  }));

  if (hash !== "" && hash !== opened.hash) {
    setOpened({ hash, token: readEnrollmentToken(hash) });
  }

  const { token } = opened;
  const toast = useToast();

  const enrollment = useMutation({
    mutationFn: async (input: EnrollInput) =>
      gate.authenticate(async () => enroll({ api, authenticator }, input)),
    onSuccess: ({ _tag }) => {
      const notice = toEnrollNotice(_tag);

      if (notice?.place === "Toast") {
        toast.show({
          id: FAILURE_TOAST_ID,
          tone: "danger",
          message: t(notice.message),
        });
      }

      if (_tag !== "Enrolled") {
        return;
      }

      queryClient.clear();

      if (router.state.matches.some(({ routeId }) => routeId === "/enroll")) {
        router.history.replace("/");
      }
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("enroll.failed"),
      });
    },
  });

  const result = enrollment.data?._tag;
  const outcome = enrollment.variables?.token === token ? result : undefined;

  return (
    <AppShell>
      <PageContainer width="narrow">
        {hash !== "" && <Navigate replace to="/enroll" />}
        <VStack gap={6}>
          <PageHeader
            description={t("enroll.description")}
            title={t("enroll.title")}
          />
          {token === undefined ? (
            <Notice tone="danger">{t("enroll.missingToken")}</Notice>
          ) : (
            <EnrollForm
              isPending={enrollment.isPending}
              onSubmit={(name) => {
                toast.close(FAILURE_TOAST_ID);
                enrollment.mutate({ token, name });
              }}
              outcome={outcome}
            />
          )}
        </VStack>
      </PageContainer>
    </AppShell>
  );
};
