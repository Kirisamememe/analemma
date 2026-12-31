import { House } from "lucide-react";
import { z } from "zod";

/** アイコンの部品が、許可リストに無いライブラリを使う。 */
export const Icon = () => <House aria-label={z.string().parse("")} />;
