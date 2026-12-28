import type { KindDefinition } from "../kinds/kind-definition";
import { articleList } from "./article-list";

/** CMS に組み込む、プリセットの種類の定義。 */
export const presetKinds: readonly KindDefinition[] = [articleList.definition];
