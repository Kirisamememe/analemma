import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { FocusScope } from "@analemma/ui/primitives/overlays";
import { Heading } from "@analemma/ui/typography";

import { ActionList } from "@/components/action-list/ui/action-list";
import { AddPasskeyDialog } from "@/features/passkeys/add-passkey-dialog";
import { DeletePasskeyDialog } from "@/features/passkeys/delete-passkey-dialog";
import { PasskeyList } from "@/features/passkeys/passkey-list";
import type { PasskeySummary } from "@/features/passkeys/passkey-row";
import { RenamePasskeyDialog } from "@/features/passkeys/rename-passkey-dialog";
import { useTranslate } from "@/i18n/use-translate";

type PasskeyDialog = "add" | "rename" | "delete";

/** パスキーの一覧と、追加・名前の変更・削除の操作。 */
export const PasskeysSection = (): ReactNode => {
  const t = useTranslate();
  const [openDialog, setOpenDialog] = useState<PasskeyDialog>();
  const [openCount, setOpenCount] = useState(0); // Dialog の key。開くたびに前の送信の結果を消す
  const [passkey, setPasskey] = useState<PasskeySummary>(); // 閉じても持ち、閉じる animation の間も出す

  const open = (dialog: PasskeyDialog): void => {
    setOpenDialog(dialog);
    setOpenCount((count) => count + 1);
  };

  const close = (): void => {
    setOpenDialog(undefined);
  };

  return (
    <FocusScope>
      <VStack as="section" gap={4}>
        <Heading level={2}>{t("passkeys.title")}</Heading>
        <ActionList as="div">
          <Button
            size="row"
            tone="dashed"
            onPress={() => {
              open("add");
            }}
          >
            <Icon name="plus" />
            {t("passkeys.add")}
          </Button>
          <PasskeyList
            onDelete={(selected) => {
              setPasskey(selected);
              open("delete");
            }}
            onRename={(selected) => {
              setPasskey(selected);
              open("rename");
            }}
          />
        </ActionList>
        <AddPasskeyDialog
          isOpen={openDialog === "add"}
          key={`add-${openCount}`}
          onClose={close}
        />
        {passkey !== undefined && (
          <>
            <RenamePasskeyDialog
              isOpen={openDialog === "rename"}
              key={`rename-${openCount}`}
              onClose={close}
              passkey={passkey}
            />
            <DeletePasskeyDialog
              isOpen={openDialog === "delete"}
              key={`delete-${openCount}`}
              onClose={close}
              passkey={passkey}
            />
          </>
        )}
      </VStack>
    </FocusScope>
  );
};
