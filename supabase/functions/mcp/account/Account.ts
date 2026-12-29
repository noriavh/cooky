import type { SupabaseClient } from "@supabase/supabase-js";
import { QueryRows } from "../shared/QueryRows.ts";
import type { IAccount } from "./IAccount.ts";

export class Account implements IAccount {
  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
  ) {}

  UserId(): string {
    return this.userId;
  }

  async FamilyId(): Promise<string | null> {
    const rows = await new QueryRows<{ family_id: string }>(
      "Lecture de la famille",
      this.client.from("family_members").select("family_id").eq("user_id", this.userId).limit(1),
    ).All();
    return rows[0]?.family_id ?? null;
  }

  async Owns(userId: string | null, familyId: string | null): Promise<boolean> {
    if (userId === this.userId) return true;
    return familyId !== null && familyId === (await this.FamilyId());
  }
}
