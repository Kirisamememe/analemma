import type { ReactNode } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { ScrollView } from "@analemma/ui/primitives/navigation";

/** 情報の欄の枠に渡す値。 */
type Props = {
  /** 欄の名前。 */
  label: string;
  /** 公開状態や日時など、ページモジュールの情報。 */
  details: ReactNode;
  /** 公開サイトが受け取るレスポンス。 */
  response: ReactNode;
};

/** 情報とレスポンスを、幅があれば左右に、無ければ上下に並べてスクロールする欄。 */
export const PanelFrame = ({ label, details, response }: Props): ReactNode => (
  <ScrollView
    className="-mx-4"
    inset="horizontal"
    label={label}
    orientation="vertical"
    scrollbar="overlay"
    trackClassName="inset-y-8"
  >
    <section aria-label={label}>
      <Grid className="grid-cols-panel-halves py-8" gap={4}>
        <div>
          <VStack className="sticky top-8" gap={4}>
            {details}
          </VStack>
        </div>
        {response}
      </Grid>
    </section>
  </ScrollView>
);
