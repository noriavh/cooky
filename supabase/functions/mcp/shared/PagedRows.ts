import { QueryRows } from "./QueryRows.ts";
import type { IQueryAnswer } from "./IQueryAnswer.ts";

export class PagedRows<Row> {
  constructor(
    private readonly action: string,
    private readonly page: (from: number, to: number) => PromiseLike<IQueryAnswer>,
    private readonly size: number = 1000,
  ) {}

  async All(): Promise<Row[]> {
    const rows: Row[] = [];
    let complete = false;
    while (!complete) {
      const batch = await new QueryRows<Row>(this.action, this.page(rows.length, rows.length + this.size - 1)).All();
      rows.push(...batch);
      complete = batch.length < this.size;
    }
    return rows;
  }
}
