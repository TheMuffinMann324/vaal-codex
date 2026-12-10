import { Loader2, TriangleAlert } from "lucide-react";

export default function Loading({ error, what }) {
  return (
    <div className="flex h-full min-h-80 flex-col items-center justify-center gap-3 p-6 text-center">
      {error ? (
        <>
          <TriangleAlert className="size-7 text-bronze" />
          <div className="font-heading text-[22px] text-bronze">Couldn't load {what}</div>
          <div className="text-sm text-muted-foreground">{String(error.message || error)}</div>
          <div className="text-sm text-muted-foreground">
            Run <code className="rounded bg-muted px-1.5 py-0.5">poe2dm web</code> (or the updater) to write the data
            into <code className="rounded bg-muted px-1.5 py-0.5">web/public/data</code>.
          </div>
        </>
      ) : (
        <>
          <Loader2 className="size-7 animate-spin text-bronze" />
          <div className="text-sm text-muted-foreground">Loading {what}…</div>
        </>
      )}
    </div>
  );
}
