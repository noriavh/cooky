import { useState } from 'react';

export const useStoredState = <T,>(storage: Storage, key: string, initial: T): [T, (value: T) => void] => {
  const [value, setValue] = useState<T>(() => {
    const saved = storage.getItem(key);
    return saved === null ? initial : (JSON.parse(saved) as T);
  });
  const save = (next: T) => {
    storage.setItem(key, JSON.stringify(next));
    setValue(next);
  };
  return [value, save];
};
