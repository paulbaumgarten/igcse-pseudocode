import { decodeSharePayload } from "./decode";

export const getSharePayloadFromUrl = () => {
  const hash = window.location.hash;
  if (!hash.startsWith("#share=")) return null;
  const encoded = hash.slice("#share=".length);
  return decodeSharePayload(encoded);
};
