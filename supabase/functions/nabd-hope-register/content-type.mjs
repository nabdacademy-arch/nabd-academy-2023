/**
 * Accept JSON media types for the public NABD Hope registration endpoint.
 * Parameters such as charset are allowed; look-alike media types are not.
 */
export function isJsonContentType(value) {
  return typeof value === "string" &&
    /^\s*application\/json(?:\s*;|$)/i.test(value);
}
