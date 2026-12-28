type Props = {
  /** 見た目の class。 */
  readonly className: string;
};

const styled = { className: "p-4" } as const;

/** 型の注釈を付けても中身を検査できない変数と、自分を指す変数を渡す部品。 */
export const SpreadVariables = (props: Props) => {
  const renamed = props as Props;
  const itself = { role: "group", ...itself };

  return (
    <>
      <span {...styled} />
      <span {...renamed} />
      <span {...itself} />
    </>
  );
};
