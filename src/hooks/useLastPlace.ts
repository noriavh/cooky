import { useEffect } from 'react';
import { LastPlace } from '@/domain/LastPlace';

export const useLastPlace = (path: string) =>
  useEffect(() => {
    const keep = () => new LastPlace(localStorage, new Date()).Keep(path);
    keep();
    document.addEventListener('visibilitychange', keep);
    return () => document.removeEventListener('visibilitychange', keep);
  }, [path]);
