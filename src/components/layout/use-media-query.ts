"use client";

import { useEffect, useState } from "react";

/** True when the media query matches. False on the server and the first paint. */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Phones and small tablets: menus open as side sheets instead of dropdowns. */
export const useIsMobile = () => useMediaQuery("(max-width: 767px)");
