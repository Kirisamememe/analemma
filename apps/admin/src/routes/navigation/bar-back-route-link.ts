import { createLink } from "@tanstack/react-router";

import { BarBackLink } from "@/components/shell/ui/page-bar/bar-back-link";

/** 戻り先を route のパスと params で書く、上部のバーの戻るリンク。 */
export const BarBackRouteLink = createLink(BarBackLink);
