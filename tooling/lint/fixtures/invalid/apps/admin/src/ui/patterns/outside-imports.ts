import { parseDate } from "@internationalized/date";
import { House } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "react-aria-components";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { tv as defaultTv } from "tailwind-variants";
import { z } from "zod";

import { tv as parentTv } from "../tv";
import { part } from "./part";

import { translate } from "@/i18n/translate";
import { tv } from "@/ui/tv";

/** patterns が import するもの。 */
export const imports = [
  parseDate,
  House,
  Button,
  createPortal,
  createRoot,
  defaultTv,
  z,
  part,
  parentTv,
  translate,
  tv,
];
/** patterns が受ける子。 */
export type Children = ReactNode;
