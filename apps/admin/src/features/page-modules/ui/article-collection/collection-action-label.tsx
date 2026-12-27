import type { ReactNode } from "react";

import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

type Props = {
  /** 文言の前に添えるアイコン。 */
  icon: IconName;
  /** ボタンの文言。 */
  label: string;
};

/** アイコンと文言を並べた、ボタンの中身。 */
export const CollectionActionLabel = ({ icon, label }: Props): ReactNode => (
  <>
    <Icon name={icon} size="sm" />
    <span className="hidden @sm:inline">{label}</span>
  </>
);
