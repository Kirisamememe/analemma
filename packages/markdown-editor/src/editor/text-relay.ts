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
