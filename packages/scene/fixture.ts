import { at, type Item, type Scene } from "./engine";
export function block(id: string, x: number, y: number): Item {
  return {
    id,
    kind: "block",
    bounds: [-69, -40, 138, 102],
    height: 22,
    ...at(x, y),
  };
}
export const before: Scene = {
  nodes: [block("A", 174, 295), block("B", 398, 365)],
  links: [{ id: "old", from: "A", to: "B" }],
};
export const after: Scene = {
  nodes: [block("A", 214, 235), block("C", 446, 235), block("D", 380, 367)],
  links: [{ id: "new", from: "A", to: "C", flow: true }],
};
