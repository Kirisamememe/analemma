import { House } from "lucide-react";
import { z } from "zod";

/** アイコンの部品が、許可の一覧に無いライブラリを使う。 */
export const Icon = () => <House aria-label={z.string().parse("")} />;
