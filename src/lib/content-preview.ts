import { createHmac, timingSafeEqual } from "node:crypto";
import { isEditorialKind } from "./editorial.ts";

export function verifyContentPreview(
  query: URLSearchParams,
  secret: string | undefined,
  now = Date.now(),
) {
  const kind = query.get("cmsPreview");
  const id = query.get("id") ?? "";
  const expires = query.get("expires") ?? "";
  const signature = query.get("signature") ?? "";
  if (
    !secret ||
    (kind !== "site-setting" && kind !== "contact-page" && !isEditorialKind(kind)) ||
    !/^[a-z0-9]{1,64}$/.test(id) ||
    !/^\d{13}$/.test(expires) ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    return null;
  const remaining = Number(expires) - now;
  if (remaining <= 0 || remaining > 10 * 60 * 1000) return null;
  const expected = createHmac("sha256", secret)
    .update(`${kind}.${id}.${expires}`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"))
    ? ({ kind, id } as const)
    : null;
}
