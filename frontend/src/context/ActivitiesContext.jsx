import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { workoutsApi } from '../api/services.js';

const ActivitiesContext = createContext({ list: [], label: (k) => k });

export function ActivitiesProvider({ children }) {
  const [list, setList] = useState([]);
  useEffect(() => { workoutsApi.activities().then((r) => setList(r.items)).catch(() => {}); }, []);
  const value = useMemo(() => {
    const map = Object.fromEntries(list.map((a) => [a.key, a]));
    return { list, byKey: map, label: (k) => map[k]?.label ?? k };
  }, [list]);
  return <ActivitiesContext.Provider value={value}>{children}</ActivitiesContext.Provider>;
}

export const useActivities = () => useContext(ActivitiesContext);
