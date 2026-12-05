import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { ModalSection } from "@analemma/ui/primitives/overlays";

import type { useUploadDialog } from "../hooks/use-upload-dialog";
import type { ImageUpload } from "../logic/image-uploads";
import { SelectedFields } from "./selected-fields";

import { UploadCarousel } from "@/features/images/ui/upload/upload-carousel";
import { UploadImageStatus } from "@/features/images/ui/upload/upload-image-status";
import { UploadProblem } from "@/features/images/ui/upload/upload-problem";

type SelectedImageProps = {
  /** 画像を追加する Dialog の状態と操作。 */
  dialog: ReturnType<typeof useUploadDialog>;
  /** 選択中の画像。 */
  selected: ImageUpload;
  /** 画像を見る画面への行き先を返す関数。 */
  imageHref: (id: string) => string;
};

/** 送る画像のカルーセルと、選択中の画像の状態・入力欄・保存の誤り。 */
export const SelectedImage = ({
  dialog,
  selected,
  imageHref,
}: SelectedImageProps): ReactNode => (
  <>
    <UploadCarousel
      uploads={dialog.uploads}
      selectedId={selected.id}
      onSelect={dialog.select}
    >
      <UploadImageStatus
        isSaving={dialog.metadata.isSaving}
        upload={selected}
        retry={dialog.focus.retry}
        restore={dialog.focus.restore}
        imageHref={imageHref}
      />
    </UploadCarousel>
    <ModalSection>
      <Stack gap={4}>
        <SelectedFields upload={selected} metadata={dialog.metadata} />
        <UploadProblem problem={dialog.problem} />
      </Stack>
    </ModalSection>
  </>
);
