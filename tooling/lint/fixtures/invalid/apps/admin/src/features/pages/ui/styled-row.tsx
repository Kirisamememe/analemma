const variables = { "--media-aspect": "1.5" };

/** 管理画面の部品の style に、検査できない形を書く。 */
export const StyledRow = () => (
  <>
    <span style={{ color: "red" }} />
    <span style={variables} />
  </>
);
