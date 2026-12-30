export type Tool = "build" | "break" | "paint";
export type BlockTypeId =
  | "block" | "steelBlock" | "goldenBlock" | "copperBlock" | "brickBlock" | "woodBlock" | "glassBlock"
  | "stoneBlock" | "sandBlock" | "iceBlock" | "marbleBlock"
  | "glassCup" | "steelCup" | "chair" | "table" | "lamp" | "bed" | "plantPot" | "waterForCup"
  | "sofa" | "bookshelf" | "window" | "door"
  | "pencil" | "book" | "notebook" | "ruler" | "eraser" | "backpack" | "globe" | "scissors" | "paintbrush"
  | "grass" | "flower" | "tree" | "rock" | "water" | "log" | "mushroom" | "cactus" | "crystal";
export type BlockData = { id: string; x: number; y: number; z: number; color: string; type?: BlockTypeId };
export type WorldData = { version: 1; blocks: BlockData[] };
