import { createLink } from "@tanstack/react-router";

import { BackLink } from "@/components/shell/ui/back-link";

/** 戻り先を route のパスと params で書く戻るリンク。 */
export const BackRouteLink = createLink(BackLink);
