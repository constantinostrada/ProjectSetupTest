export const ARRAY_FORMATS = ["indices", "brackets", "repeat", "comma"] as const;

export type ArrayFormat = typeof ARRAY_FORMATS[number];

export type QsValue = string | string[] | { [k: string]: QsValue };

export const MAX_DEPTH = 5;
