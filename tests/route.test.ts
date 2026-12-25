import { describe, expect, it } from "vitest";
import { LEVELS } from "@/data/levels";
import { NARROW_ROUTE, WIDE_ROUTE } from "@/lib/route";

describe.each([
  ["wide", WIDE_ROUTE],
  ["narrow", NARROW_ROUTE],
])("%s route", (_name, route) => {
  it("places every level inside its own chapter zone", () => {
    expect(route.nodes).toHaveLength(LEVELS.length);
    route.nodes.forEach((node, index) => {
      const zone = route.zones.find((z) => z.chapter === LEVELS[index].chapter)!;
      expect(node.y).toBeGreaterThan(zone.top);
      expect(node.y).toBeLessThan(zone.top + zone.height);
      expect(node.x).toBeGreaterThan(0);
      expect(node.x).toBeLessThan(route.width);
    });
  });

  it("connects each level to the next one", () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const from = route.nodes[i - 1];
      const to = route.nodes[i];
      expect(route.segments[i].startsWith(`M ${from.x} ${from.y} C`)).toBe(true);
      expect(route.segments[i].endsWith(`, ${to.x} ${to.y}`)).toBe(true);
    }
  });
});
