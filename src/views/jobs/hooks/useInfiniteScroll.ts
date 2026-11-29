import { useCallback, useEffect, useRef, type RefCallback } from 'react';

type InfiniteScrollOptions = {
  canLoadMore: boolean;
  onLoadMore: () => void;
};

const ROOT_MARGIN = '400px';

/**
 * Ref for a sentinel after the list. Loads the next page each time the sentinel
 * comes into view, so a sentinel that stays visible loads one page and stops.
 */
export function useInfiniteScroll(options: InfiniteScrollOptions): RefCallback<HTMLElement> {
  const latest = useRef(options);

  useEffect(() => {
    latest.current = options;
  });

  return useCallback((node: HTMLElement) => {
    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible && latest.current.canLoadMore) latest.current.onLoadMore();
      },
      { rootMargin: ROOT_MARGIN },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);
}
