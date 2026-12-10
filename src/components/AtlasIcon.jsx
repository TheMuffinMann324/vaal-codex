import { cn } from "@/lib/utils";
import { dataUrl } from "../data.js";

/** One icon cut out of a sprite sheet ({ src, cell, cols }) at `size` px. */
export default function AtlasIcon({ atlas, index, size, className, style }) {
  if (index === undefined || index === null) {
    return <div className={cn("atlas-icon", className)} style={{ width: size, height: size, ...style }} />;
  }
  const { cols } = atlas;
  return (
    <div
      className={cn("atlas-icon", className)}
      style={{
        width: size,
        height: size,
        backgroundImage: `url("${dataUrl(atlas.src)}")`,
        backgroundSize: `${cols * size}px auto`,
        backgroundPosition: `-${(index % cols) * size}px -${Math.floor(index / cols) * size}px`,
        ...style,
      }}
    />
  );
}
