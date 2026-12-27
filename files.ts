// What is kept in files: written in one go, so that nobody reads half of one,
// and read without trust in what is there.

import { readFileSync, renameSync, writeFileSync } from "node:fs";

export function writeJson(file: string, value: unknown): void {
  writeFileSync(`${file}.new`, JSON.stringify(value));
  renameSync(`${file}.new`, file);
}

/** What the file says; `undefined` where it is missing or cut off. */
export function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

/** The fields of what was read, none where it is something else. */
export function fieldsOf(value: unknown): { readonly [field: string]: unknown } {
  return typeof value === "object" && value !== null ? (value as { [field: string]: unknown }) : {};
}
