import { useEffect, useRef, useCallback } from "react";

export function useKeyboardNavigation(
  itemsRef: React.MutableRefObject<(HTMLElement | null)[]>,
  onSelect?: (index: number) => void,
  onClose?: () => void
) {
  const currentIndex = useRef(-1);

  const focusItem = useCallback((index: number) => {
    const item = itemsRef.current[index];
    if (item) {
      item.focus();
      currentIndex.current = index;
    }
  }, [itemsRef]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const items = itemsRef.current.filter(Boolean) as HTMLElement[];
      if (items.length === 0) return;

      switch (event.key) {
        case "ArrowDown":
        case "ArrowRight":
          event.preventDefault();
          const nextIndex = (currentIndex.current + 1) % items.length;
          focusItem(nextIndex);
          break;
        case "ArrowUp":
        case "ArrowLeft":
          event.preventDefault();
          const prevIndex = (currentIndex.current - 1 + items.length) % items.length;
          focusItem(prevIndex);
          break;
        case "Home":
          event.preventDefault();
          focusItem(0);
          break;
        case "End":
          event.preventDefault();
          focusItem(items.length - 1);
          break;
        case "Enter":
        case " ":
          event.preventDefault();
          if (currentIndex.current >= 0 && onSelect) {
            onSelect(currentIndex.current);
          }
          break;
        case "Escape":
          event.preventDefault();
          if (onClose) onClose();
          break;
        case "Tab":
          // Allow default tab behavior
          break;
        default:
          break;
      }
    },
    [itemsRef, focusItem, onSelect, onClose]
  );

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && onClose) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, [onClose]);

  return { handleKeyDown, focusItem, currentIndex };
}

export function useFocusTrap(enabled: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    const container = containerRef.current;
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;

      if (event.shiftKey) {
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement?.focus();
        }
      }
    };

    container.addEventListener("keydown", handleTab);
    firstElement?.focus();

    return () => container.removeEventListener("keydown", handleTab);
  }, [enabled]);

  return containerRef;
}

export function useAnnouncer() {
  const announcerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!announcerRef.current) {
      const div = document.createElement("div");
      div.setAttribute("role", "status");
      div.setAttribute("aria-live", "polite");
      div.setAttribute("aria-atomic", "true");
      div.className = "sr-only";
      document.body.appendChild(div);
      announcerRef.current = div;
    }
    return () => {
      if (announcerRef.current) {
        document.body.removeChild(announcerRef.current);
        announcerRef.current = null;
      }
    };
  }, []);

  const announce = useCallback((message: string, priority: "polite" | "assertive" = "polite") => {
    if (announcerRef.current) {
      announcerRef.current.setAttribute("aria-live", priority);
      announcerRef.current.textContent = message;
    }
  }, []);

  return announce;
}