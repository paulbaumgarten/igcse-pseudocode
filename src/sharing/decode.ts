import { decompressFromEncodedURIComponent } from "lz-string";
import { SharePayload } from "./encode";

export const decodeSharePayload = (encoded: string): SharePayload | null => {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    return JSON.parse(json) as SharePayload;
  } catch {
    return null;
  }
};
