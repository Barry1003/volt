import { siFacebook, siInstagram, siTiktok, siYoutube, siX } from "simple-icons";
import type { SocialKey } from "@/lib/store";

const paths: Record<SocialKey, string> = {
  facebook: siFacebook.path,
  instagram: siInstagram.path,
  tiktok: siTiktok.path,
  youtube: siYoutube.path,
  x: siX.path,
};

export function SocialIcon({ name, size = 16 }: { name: SocialKey; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}
