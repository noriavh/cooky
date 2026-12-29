import type { BaseRow } from "./BaseRow.ts";

export interface BaseLinkRow {
  readonly quantity: number;
  readonly base: BaseRow;
}
