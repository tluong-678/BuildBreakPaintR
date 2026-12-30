export type Tool = "build" | "break" | "paint";
export type BlockTypeId =
  | "block" | "steelBlock" | "goldenBlock" | "copperBlock" | "brickBlock" | "woodBlock" | "glassBlock"
  | "glassCup" | "steelCup" | "chair" | "table" | "lamp" | "bed" | "plantPot" | "waterForCup"
  | "pencil" | "book" | "notebook" | "ruler" | "eraser" | "backpack" | "globe"
  | "grass" | "flower" | "tree" | "rock" | "water" | "log";
export type BlockData = { id: string; x: number; y: number; z: number; color: string; type?: BlockTypeId };
export type WorldData = { version: 1; blocks: BlockData[] };
