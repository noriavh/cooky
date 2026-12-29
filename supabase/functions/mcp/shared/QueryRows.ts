import { DatabaseFailure } from "./DatabaseFailure.ts";
import type { IQueryAnswer } from "./IQueryAnswer.ts";

export class QueryRows<Row> {
  constructor(
    private readonly action: string,
    private readonly query: PromiseLike<IQueryAnswer>,
  ) {}

  async All(): Promise<Row[]> {
    const answer = await this.query;
    if (answer.error) throw new DatabaseFailure(this.action, answer.error.code, answer.error.message);
    return Array.isArray(answer.data) ? answer.data as Row[] : [];
  }
}
