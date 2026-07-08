import { useEffect } from "react";

interface AdSlotProps {
  slot?: string;
  format?: string;
  className?: string;
  label?: string;
}

/**
 * Google AdSense placeholder. Set VITE_ADSENSE_CLIENT in env to activate.
 * Until then, renders a neutral placeholder so layout is preserved.
 */
export function AdSlot({ slot = "0000000000", format = "auto", className = "", label = "Advertisement" }: AdSlotProps) {
  const client = (import.meta as any).env?.VITE_ADSENSE_CLIENT as string | undefined;

  useEffect(() => {
    if (!client) return;
    try {
      // @ts-expect-error - adsbygoogle global
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // noop
    }
  }, [client]);

  return (
    <div className={`my-6 w-full ${className}`}>
      <p className="mb-1 text-center text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      {client ? (
        <ins
          className="adsbygoogle block"
          style={{ display: "block" }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      ) : (
        <div className="flex h-24 w-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-xs text-muted-foreground">
          Ad space
        </div>
      )}
    </div>
  );
}
