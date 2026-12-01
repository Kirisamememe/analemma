import {
  Annotation,
  Transaction,
  type TransactionSpec,
} from "@codemirror/state";

const relayed = Annotation.define<boolean>();

/** 片方のエディタで起きた本文の変更を、もう片方に送る形にする。 */
export const relayOf = (
  transaction: Transaction,
): TransactionSpec | undefined => {
  if (transaction.changes.empty || transaction.annotation(relayed) === true) {
    return undefined;
  }

  const userEvent = transaction.annotation(Transaction.userEvent);

  return {
    changes: transaction.changes,
    annotations: [
      relayed.of(true),
      ...(userEvent === undefined ? [] : [Transaction.userEvent.of(userEvent)]),
    ],
  };
};

/** 変更の後の本文で、変わった範囲のうち、最後のものの終わりの位置。 */
export const lastChangedEnd = (
  transaction: Transaction,
): number | undefined => {
  const ends: number[] = [];

  transaction.changes.iterChangedRanges((...[, , , end]) => {
    ends.push(end);
  });

  return ends.at(-1);
};
