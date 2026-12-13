/** 題の表示に渡す値。 */
type Props = {
  /** 表示する題。 */
  readonly title: string;
};

/** 記事の題の表示。 */
export const Title = ({ title }: Props) => <h1>{title}</h1>;
