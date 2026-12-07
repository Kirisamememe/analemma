import { merge } from "./tv";

/** 中身の class を受け取る箱に渡す値。 */
type Props = {
  /** 中身の class。 */
  readonly contentClassName: string;
};

/** 中身の class を受け取る箱。 */
export const Box = ({ contentClassName }: Props) => (
  <div className={merge(contentClassName)} />
);
