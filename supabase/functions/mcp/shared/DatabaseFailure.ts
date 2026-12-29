export class DatabaseFailure extends Error {
  constructor(action: string, code: string, detail: string) {
    super(`${action} : ${new Map([
      ["42501", `accès refusé (${detail})`],
      ["23505", "un élément portant ce nom existe déjà"],
      ["23503", "un élément lié n'existe pas ou plus"],
    ]).get(code) ?? detail}`);
  }
}
