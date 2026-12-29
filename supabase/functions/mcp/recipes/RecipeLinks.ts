import type { BaseInput } from "./BaseInput.ts";

export class RecipeLinks {
  constructor(
    private readonly tagIds: string[] | undefined,
    private readonly bases: BaseInput[] | undefined,
  ) {}

  Serialize(): Record<string, unknown> {
    return {
      p_tag_ids: this.tagIds ?? null,
      p_bases: this.bases?.map(({ recipe_id, quantity }) => ({ base_id: recipe_id, quantity })) ?? null,
    };
  }
}
