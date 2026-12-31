import { safe } from "@orpc/client";
import type { ParseKeysWithoutVariables } from "i18next";
import { useState } from "react";
import { createPortal } from "react-dom";

/** 失敗と翻訳キーと React の状態。 */
export const dependencies = [safe, useState, createPortal];
/** 引数を取らない翻訳キー。 */
export type NoticeKey = ParseKeysWithoutVariables;
