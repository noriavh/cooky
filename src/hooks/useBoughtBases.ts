import { useStoredState } from './useStoredState';

export const useBoughtBases = (): [string[], (baseId: string, isBought: boolean) => void] => {
  const [bought, setBought] = useStoredState<string[]>(localStorage, 'cooky.bought-bases', []);
  const choose = (baseId: string, isBought: boolean) => {
    const others = bought.filter((id) => id !== baseId);
    setBought(isBought ? [...others, baseId] : others);
  };
  return [bought, choose];
};
