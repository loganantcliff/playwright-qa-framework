/** Formats integer cents the same way the app does, e.g. 4999 -> "$49.99". */
export const formatMoney = (cents: number): string => `$${(cents / 100).toFixed(2)}`;
