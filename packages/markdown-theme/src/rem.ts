/** 1rem が 16px のときの px の値を、rem の長さにする。 */
export const rem = (px: number): string => `${String(px / 16)}rem`;
