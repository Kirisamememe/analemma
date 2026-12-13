import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Heading, Text } from "@analemma/ui/typography";

type Props = {
  /** 見出し。 */
  title: string | undefined;
  /** 補足。 */
  note: string | undefined;
  /** 送っているか。 */
  isSaving: boolean;
  /** 送っている間に出す文言。 */
  saving: string;
  /** ボタンの文言。 */
  label: string;
  /** 押したときに呼ぶ関数。 */
  onPress: (count: number) => void;
};

const hasText = (text: string | undefined): text is string =>
  text !== undefined && text !== "";

/** ロジックを JSX の外に出した部品。 */
export const PlainJsx = (props: Props) => {
  const { title, note, isSaving, saving, label, onPress } = props;
  const noteLine = note !== undefined && <Text>{note}</Text>;

  const press = (): void => {
    const first = 1;
    const second = 2;
    onPress(first + second);
  };

  return (
    <VStack as="section">
      {hasText(title) && <Heading level={2}>{title}</Heading>}
      {!isSaving && <Text>{note ?? "none"}</Text>}
      {saving.length === label.length - 1 ? (
        <Text>{saving}</Text>
      ) : (
        <Text>{label}</Text>
      )}
      {isSaving ? <Text>{saving}</Text> : <VStack>{noteLine}</VStack>}
      <Button
        onPress={() => {
          press();
          onPress(0);
        }}
      >
        {label}
      </Button>
    </VStack>
  );
};
