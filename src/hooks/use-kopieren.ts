import { useCallback, useEffect, useRef, useState } from "react";

async function inZwischenablage(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Fallback unten */
  }
  // Fallback für ältere Browser / unsichere Kontexte
  const feld = document.createElement("textarea");
  feld.value = text;
  feld.setAttribute("readonly", "");
  feld.style.position = "fixed";
  feld.style.opacity = "0";
  document.body.appendChild(feld);
  feld.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(feld);
  return ok;
}

export function useKopieren() {
  const [status, setStatus] = useState<"idle" | "kopiert" | "fehler">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const kopiere = useCallback(async (text: string) => {
    const ok = await inZwischenablage(text);
    setStatus(ok ? "kopiert" : "fehler");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2200);
  }, []);

  return { status, kopiere };
}
