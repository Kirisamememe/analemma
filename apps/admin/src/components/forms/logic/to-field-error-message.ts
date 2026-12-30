import { joinSentences } from "@/i18n/join-sentences";

/** フォームの誤りから表示する文言を取り出す。 */
export const toFieldErrorMessage = (
  errors: readonly unknown[],
): string | undefined => {
  const message = joinSentences(
    errors.flatMap((error) =>
      typeof error === "string" && error !== "" ? [error] : [],
    ),
  );

  return message === "" ? undefined : message;
};
