"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  type RefCallback,
} from "react";
import {
  icon,
  mount,
  type CutFrost,
  type CutFrostChange,
  type IconName,
} from "@hexwarrior6/web-ui";

// React binding for Cut Frost (@hexwarrior6/web-ui).
//
// The library ships CSS classes plus mount(root), not React components, so JSX
// renders its documented markup and this file only bridges the lifecycles:
// mount once per region, refresh after every commit, destroy on detach.
// No styles or widgets live here.

/** Hands a React-rendered `.hx` region to Cut Frost and exposes its instance. */
export function useHex6<T extends HTMLElement>() {
  const api = useRef<CutFrost | null>(null);

  // React 19 runs the returned cleanup when the node detaches, so a region
  // that unmounts (or remounts) is destroyed (or mounted) with it.
  const ref: RefCallback<T> = useCallback((node) => {
    if (!node) return;
    const ui = mount(node);
    api.current = ui;
    return () => {
      ui.destroy();
      if (api.current === ui) api.current = null;
    };
  }, []);

  // React can add or re-render enhanced controls on any commit.
  useLayoutEffect(() => {
    api.current?.refresh();
  });

  return { ref, api };
}

/**
 * Returns a ref that subscribes an element to `hx-change`, the event Cut
 * Frost's toggles and segmented controls dispatch.
 */
export function useHex6Change<T extends HTMLElement>(
  onChange: (detail: CutFrostChange["detail"]) => void,
): RefCallback<T> {
  const handler = useRef(onChange);
  useLayoutEffect(() => {
    handler.current = onChange;
  });

  return useCallback((node) => {
    if (!node) return;
    const listener = (event: Event) =>
      handler.current((event as CutFrostChange).detail);
    node.addEventListener("hx-change", listener);
    return () => node.removeEventListener("hx-change", listener);
  }, []);
}

/** `icon()` returns an SVG string; render it verbatim as a layout-transparent node. */
export function Icon({
  name,
  size = 17,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={className ? `contents ${className}` : "contents"}
      dangerouslySetInnerHTML={{ __html: icon(name, size) }}
    />
  );
}
