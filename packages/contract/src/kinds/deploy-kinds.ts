import { z } from "zod";

import { deployAccess } from "../access-errors";
import { contentIssues } from "./content-issues";
import { kindDefinitionList, kindName } from "./kind-definition";

const incompatiblePageModule = z.object({
  kind: kindName,
  id: z.uuid().describe("ページモジュールの ID。"),
  slug: z.string().describe("ページモジュールの slug。"),
  title: z.string().describe("ページモジュールのタイトル。"),
  issues: contentIssues,
});

const kindChange = z.object({
  name: kindName,
  change: z
    .enum(["created", "updated", "unchanged"])
    .describe("送った定義で、種類がどう変わったか。"),
});

/** デプロイのときに、公開サイトの種類の定義を送る procedure の contract。 */
export const deployKinds = {
  push: deployAccess
    .errors({
      INCOMPATIBLE_PAGE_MODULES: {
        status: 409,
        data: z.object({ pageModules: z.array(incompatiblePageModule) }),
      },
      PRESET_KIND_NAMES: {
        status: 409,
        data: z.object({
          names: z
            .array(kindName)
            .describe("プリセットの種類が使っている、送れない名前。"),
        }),
      },
    })
    .route({
      method: "POST",
      path: "/deploy/kinds",
      summary: "種類の定義を送る",
    })
    .input(z.object({ kinds: kindDefinitionList }))
    .output(z.object({ kinds: z.array(kindChange) })),
};
