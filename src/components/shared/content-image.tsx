import Image, { type ImageProps } from "next/image";
import { isRemoteImage } from "@/lib/utils";

/**
 * Wrapper around `next/image` for catalog artwork.
 *
 * Remote artwork (e.g. TMDB posters, backdrops and episode stills) is loaded
 * directly by the browser instead of going through the Next.js image
 * optimizer. This keeps external artwork working when the server cannot reach
 * the CDN (for example behind a local proxy) and avoids SSRF private-IP blocks.
 */
export function ContentImage({ src, alt, unoptimized, ...props }: ImageProps) {
  const isRemote = typeof src === "string" && isRemoteImage(src);
  return <Image src={src} alt={alt} unoptimized={unoptimized || isRemote} {...props} />;
}
