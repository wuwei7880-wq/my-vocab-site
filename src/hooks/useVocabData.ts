import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IndexEntry, VocabEntry } from '../types/vocab';

const DATA_BASE = `${import.meta.env.BASE_URL}data`;

export function formatUnitNumber(unit: number): string {
  return String(unit).padStart(2, '0');
}

export function useVocabData() {
  const [indexList, setIndexList] = useState<IndexEntry[]>([]);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState<string | null>(null);

  const [unitCache, setUnitCache] = useState<Record<number, VocabEntry[]>>({});
  const [loadingUnits, setLoadingUnits] = useState<Record<number, boolean>>({});
  const [unitErrors, setUnitErrors] = useState<Record<number, string>>({});

  const inflightRef = useRef<Map<number, Promise<VocabEntry[]>>>(new Map());

  useEffect(() => {
    let cancelled = false;
    setIndexLoading(true);
    setIndexError(null);

    fetch(`${DATA_BASE}/index.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`无法加载索引文件 (HTTP ${res.status})`);
        return res.json() as Promise<IndexEntry[]>;
      })
      .then((data) => {
        if (cancelled) return;
        setIndexList(Array.isArray(data) ? data : []);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setIndexError(err instanceof Error ? err.message : '加载词库索引失败');
      })
      .finally(() => {
        if (!cancelled) setIndexLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const unitsMeta = useMemo(() => {
    const map = new Map<number, IndexEntry[]>();
    for (const item of indexList) {
      const list = map.get(item.unit);
      if (list) {
        list.push(item);
      } else {
        map.set(item.unit, [item]);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([unit, words]) => ({ unit, words }));
  }, [indexList]);

  const loadUnit = useCallback(
    async (unit: number): Promise<VocabEntry[] | null> => {
      if (unitCache[unit]) {
        return unitCache[unit];
      }
      const existing = inflightRef.current.get(unit);
      if (existing) {
        return existing;
      }

      setLoadingUnits((prev) => ({ ...prev, [unit]: true }));
      setUnitErrors((prev) => {
        if (!prev[unit]) return prev;
        const next = { ...prev };
        delete next[unit];
        return next;
      });

      const fileName = `unit-${formatUnitNumber(unit)}.json`;
      const promise = fetch(`${DATA_BASE}/units/${fileName}`)
        .then((res) => {
          if (!res.ok) throw new Error(`Unit ${formatUnitNumber(unit)} 尚未生成或加载失败`);
          return res.json() as Promise<VocabEntry[]>;
        })
        .then((entries) => {
          setUnitCache((prev) => ({ ...prev, [unit]: entries }));
          return entries;
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : '加载单元数据失败';
          setUnitErrors((prev) => ({ ...prev, [unit]: msg }));
          return [];
        })
        .finally(() => {
          inflightRef.current.delete(unit);
          setLoadingUnits((prev) => ({ ...prev, [unit]: false }));
        });

      inflightRef.current.set(unit, promise);
      return promise;
    },
    [unitCache]
  );

  return {
    indexList,
    indexLoading,
    indexError,
    unitsMeta,
    unitCache,
    loadingUnits,
    unitErrors,
    loadUnit,
  };
}
