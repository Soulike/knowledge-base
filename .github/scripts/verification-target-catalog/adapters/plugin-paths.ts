export function isValidPluginSegment(segment: string): boolean {
  return segment.length > 0 && segment !== "." && segment !== "..";
}
