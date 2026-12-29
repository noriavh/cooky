export interface IAccount {
  UserId(): string;
  FamilyId(): Promise<string | null>;
  Owns(userId: string | null, familyId: string | null): Promise<boolean>;
}
