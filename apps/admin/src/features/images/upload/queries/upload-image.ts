import { defaultImageTitle } from "@analemma/contract";

import { isUnavailable } from "@/api/api-errors";
import type { ApiClient, UploadProgressCallback } from "@/api/api-types";
import { callApi } from "@/api/call-api";

type UploadRequest = {
  /** 送るファイル。 */
  file: File;
  /** このファイルの送信済みの割合を受け取る関数。 */
  onUploadProgress?: UploadProgressCallback;
};

const send = async (
  api: ApiClient,
  { file, onUploadProgress }: UploadRequest,
) => {
  try {
    return await callApi(
      api.admin.images.upload(
        { photo: file, title: defaultImageTitle(file.name) },
        { context: { onUploadProgress } },
      ),
      ["UNSUPPORTED_FORMAT", "UNAUTHORIZED"],
    );
  } catch (error) {
    if (isUnavailable(error)) return { _tag: "Busy" } as const;

    throw error;
  }
};

/** 画像1枚を送り、server が作った画像か、受けない形式だったか、受付が埋まっていたか、セッションが切れたことを返す。 */
export const uploadImage = async (api: ApiClient, request: UploadRequest) => {
  const result = await send(api, request);

  if (result._tag === "Busy") return result;

  if (result._tag === "Succeeded") {
    return { _tag: "Added", image: result.data } as const;
  }

  return result.code === "UNAUTHORIZED"
    ? ({ _tag: "SessionExpired", error: result.error } as const)
    : ({ _tag: "Unsupported" } as const);
};

/** 送った画像の変換の結果を取り直す、query のキー。 */
export const uploadConversionKey = (imageId: string | null) =>
  ["admin", "images", "upload-conversion", imageId] as const;
