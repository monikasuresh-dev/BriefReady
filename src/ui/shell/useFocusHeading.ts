import { useCallback, useEffect, useRef, useState } from 'react';

// After a state change, call request() and the heading takes focus once it has rendered.
// Give the heading tabIndex={-1} so it can receive focus without joining the tab order.
export function useFocusHeading<T extends HTMLElement = HTMLHeadingElement>() {
  const ref = useRef<T>(null);
  const [pending, setPending] = useState(0);
  const request = useCallback(() => setPending((count) => count + 1), []);

  useEffect(() => {
    if (pending > 0) ref.current?.focus();
  }, [pending]);

  return { ref, request };
}
