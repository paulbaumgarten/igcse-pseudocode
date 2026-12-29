import { compressToEncodedURIComponent } from "lz-string";

export type SharePayload = {
  v: 1;
  exerciseId?: string;
  title?: string;
  code: string;
};

export const encodeSharePayload = (payload: SharePayload): string => {
  return compressToEncodedURIComponent(JSON.stringify(payload));
};

export const buildShareUrl = (payload: SharePayload): string => {
  const encoded = encodeSharePayload(payload);
  return `${window.location.origin}${window.location.pathname}#share=${encoded}`;
};
