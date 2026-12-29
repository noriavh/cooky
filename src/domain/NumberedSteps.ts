export interface NumberedStep<T> {
  step: T;
  number: number | null;
}

export class NumberedSteps<T extends { is_title: boolean }> {
  constructor(private readonly steps: T[]) {}

  All(): NumberedStep<T>[] {
    const numbered: NumberedStep<T>[] = [];
    for (const step of this.steps) {
      numbered.push({ step, number: step.is_title ? null : this.Count(numbered) + 1 });
    }
    return numbered;
  }

  Total(): number {
    return this.Count(this.All());
  }

  private Count(numbered: NumberedStep<T>[]): number {
    return numbered.filter(({ number }) => number !== null).length;
  }
}
