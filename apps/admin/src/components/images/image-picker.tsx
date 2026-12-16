import { type ReactNode, type Ref, useCallback, useRef } from "react";

import { Modal, ModalSection } from "@analemma/ui/primitives/overlays";

import {
  type PickerSelection,
  useImageSelection,
} from "./hooks/use-image-selection";
import {
  ChoiceConditionsContext,
  SelectionSourceContext,
} from "./image-choice-context";
import { ImageChoice } from "./picker/image-choice";
import { ImagePickerBody } from "./picker/image-picker-body";
import { SelectionActions } from "./picker/selection-actions";
import { SelectionStatus } from "./picker/selection-status";

import { useTranslate } from "@/i18n/use-translate";
import type { ImageSummary } from "@/queries/images-query";

type Props = PickerSelection & {
  /** 非公開の画像を候補から除くか。 */
  excludesUnpublished?: boolean;
  /** 選択を取り消す。 */
  onClose: () => void;
};

const renderChoice = (
  image: ImageSummary,
  focus: Ref<HTMLInputElement>,
): ReactNode => <ImageChoice image={image} focus={focus} />;

/** 画像の一覧から1枚または複数枚を選ぶ Dialog。 */
export const ImagePicker = (props: Props): ReactNode => {
  const t = useTranslate();
  const cancel = useRef<HTMLButtonElement>(null);
  const { excludesUnpublished = false, isPending = false, onClose } = props;
  const selection = useImageSelection(props);
  const { source, conditions, count, confirm } = selection;

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) onClose();
    },
    [onClose],
  );

  return (
    <Modal
      closeLabel={t("ui.close")}
      isPending={isPending}
      isOpen
      size="2xl"
      footer={{
        start: <SelectionStatus selection={selection} />,
        end: (
          <SelectionActions
            cancel={cancel}
            onClose={onClose}
            pending={isPending}
            subscribe={source.subscribe}
            count={count}
            confirm={confirm}
          />
        ),
      }}
      onOpenChange={onOpenChange}
      title={t("imagePicker.title")}
    >
      <SelectionSourceContext value={source}>
        <ChoiceConditionsContext value={conditions}>
          <ModalSection>
            <ImagePickerBody
              excludesUnpublished={excludesUnpublished}
              singleChoice={props.mode === "single"}
              fallbackFocus={cancel}
              renderChoice={renderChoice}
            />
          </ModalSection>
        </ChoiceConditionsContext>
      </SelectionSourceContext>
    </Modal>
  );
};
