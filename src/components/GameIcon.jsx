import { cn } from "@/lib/utils";
import { dataUrl } from "../data.js";

/** Item art exported from the game (public/data/*.png), e.g. the Uncut Skill Gem. */
export default function GameIcon({ name, className, alt = "" }) {
  return <img src={dataUrl(name)} alt={alt} draggable={false} className={cn("object-contain select-none", className)} />;
}
