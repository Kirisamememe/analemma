import { isolateHistory } from "@codemirror/commands";
import {
  Annotation,
  Transaction,
  type TransactionSpec,
} from "@codemirror/state";

const relayed = Annotation.define<boolean>();

/** もう片方のエディタから送られてきた変更かを返す。 */
export const isRelayed = (transaction: Transaction): boolean =>
  transaction.annotation(relayed) === true;

/** 片方のエディタで起きた本文の変更を、選択を動かさずに送る形にする。 */
export const relayOf = (
  transaction: Transaction,
): TransactionSpec | undefined => {
  if (transaction.changes.empty || isRelayed(transaction)) {
    return undefined;
  }

  const boundary = transaction.annotation(isolateHistory);
  const userEvent = transaction.annotation(Transaction.userEvent);

  return {
    changes: transaction.changes,
    annotations: [
      relayed.of(true),
      ...(boundary === undefined ? [] : [isolateHistory.of(boundary)]),
      ...(userEvent === undefined ? [] : [Transaction.userEvent.of(userEvent)]),
    ],
  };
};

/** 片方のエディタで起きた本文の変更を、取り消しの履歴を持つ側に送る形にする。 */
export const relayToOwner = (transaction: Transaction): TransactionSpec[] => {
  const spec = relayOf(transaction);

  return spec === undefined
    ? []
    : [
        {
          selection: transaction.startState.selection,
          annotations: [relayed.of(true), Transaction.addToHistory.of(false)],
        },
        { ...spec, selection: transaction.newSelection },
      ];
};
