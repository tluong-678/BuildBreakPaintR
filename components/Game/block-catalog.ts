import type { TKey } from "../../lib/i18n";
import type { BlockTypeId } from "./types";

export type BlockCategory = "materials" | "houseThings" | "schoolThings" | "natureThings";
export type BlockShape = "cube" | "cup" | "chair" | "table" | "lamp" | "bed" | "plantPot"
  | "waterForCup" | "sofa" | "bookshelf" | "window" | "door"
  | "pencil" | "book" | "notebook" | "ruler" | "eraser" | "backpack" | "globe" | "scissors" | "paintbrush"
  | "grass" | "flower" | "tree" | "rock" | "water" | "log" | "mushroom" | "cactus" | "crystal";

export type CatalogItem = {
  id: BlockTypeId;
  category: BlockCategory;
  label: TKey;
  color: string;
  shape: BlockShape;
  texture: "plain" | "steel" | "gold" | "copper" | "brick" | "wood" | "glass" | "fabric" | "paper" | "nature" | "water" | "stone" | "sand" | "ice" | "marble";
};

export const BLOCK_CATEGORIES: Array<{ id: BlockCategory; label: TKey }> = [
  { id: "materials", label: "blocksMaterials" },
  { id: "houseThings", label: "blocksHouse" },
  { id: "schoolThings", label: "blocksSchool" },
  { id: "natureThings", label: "blocksNature" }
];

export const BLOCK_CATALOG: CatalogItem[] = [
  { id: "block", category: "materials", label: "itemBlock", color: "#b47a3f", shape: "cube", texture: "plain" },
  { id: "steelBlock", category: "materials", label: "itemSteelBlock", color: "#93a5b2", shape: "cube", texture: "steel" },
  { id: "goldenBlock", category: "materials", label: "itemGoldenBlock", color: "#f2c14e", shape: "cube", texture: "gold" },
  { id: "copperBlock", category: "materials", label: "itemCopperBlock", color: "#c87845", shape: "cube", texture: "copper" },
  { id: "brickBlock", category: "materials", label: "itemBrickBlock", color: "#b94c43", shape: "cube", texture: "brick" },
  { id: "woodBlock", category: "materials", label: "itemWoodBlock", color: "#87532d", shape: "cube", texture: "wood" },
  { id: "glassBlock", category: "materials", label: "itemGlassBlock", color: "#71d7e8", shape: "cube", texture: "glass" },
  { id: "stoneBlock", category: "materials", label: "itemStoneBlock", color: "#87949b", shape: "cube", texture: "stone" },
  { id: "sandBlock", category: "materials", label: "itemSandBlock", color: "#e5bd75", shape: "cube", texture: "sand" },
  { id: "iceBlock", category: "materials", label: "itemIceBlock", color: "#9ce9f5", shape: "cube", texture: "ice" },
  { id: "marbleBlock", category: "materials", label: "itemMarbleBlock", color: "#ddd9e8", shape: "cube", texture: "marble" },
  { id: "glassCup", category: "houseThings", label: "itemGlassCup", color: "#80d9e8", shape: "cup", texture: "glass" },
  { id: "steelCup", category: "houseThings", label: "itemSteelCup", color: "#a9b5c3", shape: "cup", texture: "steel" },
  { id: "chair", category: "houseThings", label: "itemChair", color: "#a56c3d", shape: "chair", texture: "wood" },
  { id: "table", category: "houseThings", label: "itemTable", color: "#b57b45", shape: "table", texture: "wood" },
  { id: "lamp", category: "houseThings", label: "itemLamp", color: "#f5d76e", shape: "lamp", texture: "gold" },
  { id: "bed", category: "houseThings", label: "itemBed", color: "#819ce3", shape: "bed", texture: "fabric" },
  { id: "plantPot", category: "houseThings", label: "itemPlantPot", color: "#ba6650", shape: "plantPot", texture: "brick" },
  { id: "waterForCup", category: "houseThings", label: "itemWaterForCup", color: "#4aa9e8", shape: "water", texture: "water" },
  { id: "sofa", category: "houseThings", label: "itemSofa", color: "#a65b65", shape: "sofa", texture: "fabric" },
  { id: "bookshelf", category: "houseThings", label: "itemBookshelf", color: "#87532d", shape: "bookshelf", texture: "wood" },
  { id: "window", category: "houseThings", label: "itemWindow", color: "#71d7e8", shape: "window", texture: "glass" },
  { id: "door", category: "houseThings", label: "itemDoor", color: "#87532d", shape: "door", texture: "wood" },
  { id: "pencil", category: "schoolThings", label: "itemPencil", color: "#f2c94c", shape: "pencil", texture: "wood" },
  { id: "book", category: "schoolThings", label: "itemBook", color: "#cf5963", shape: "book", texture: "paper" },
  { id: "notebook", category: "schoolThings", label: "itemNotebook", color: "#5c8ddd", shape: "notebook", texture: "paper" },
  { id: "ruler", category: "schoolThings", label: "itemRuler", color: "#f0d47a", shape: "ruler", texture: "wood" },
  { id: "eraser", category: "schoolThings", label: "itemEraser", color: "#ed91af", shape: "eraser", texture: "plain" },
  { id: "backpack", category: "schoolThings", label: "itemBackpack", color: "#5478bd", shape: "backpack", texture: "fabric" },
  { id: "globe", category: "schoolThings", label: "itemGlobe", color: "#4b9bd8", shape: "globe", texture: "nature" },
  { id: "scissors", category: "schoolThings", label: "itemScissors", color: "#b7c8d2", shape: "scissors", texture: "steel" },
  { id: "paintbrush", category: "schoolThings", label: "itemPaintbrush", color: "#e9a23b", shape: "paintbrush", texture: "wood" },
  { id: "grass", category: "natureThings", label: "itemGrass", color: "#6cbf62", shape: "grass", texture: "nature" },
  { id: "flower", category: "natureThings", label: "itemFlower", color: "#e878a7", shape: "flower", texture: "nature" },
  { id: "tree", category: "natureThings", label: "itemTree", color: "#4f9d55", shape: "tree", texture: "nature" },
  { id: "rock", category: "natureThings", label: "itemRock", color: "#87949b", shape: "rock", texture: "steel" },
  { id: "water", category: "natureThings", label: "itemWater", color: "#4aa9e8", shape: "water", texture: "water" },
  { id: "log", category: "natureThings", label: "itemLog", color: "#88542e", shape: "log", texture: "wood" },
  { id: "mushroom", category: "natureThings", label: "itemMushroom", color: "#e87866", shape: "mushroom", texture: "nature" },
  { id: "cactus", category: "natureThings", label: "itemCactus", color: "#4f9d55", shape: "cactus", texture: "nature" },
  { id: "crystal", category: "natureThings", label: "itemCrystal", color: "#9d83eb", shape: "crystal", texture: "ice" }
];

export function getCatalogItem(type: BlockTypeId | undefined): CatalogItem {
  return BLOCK_CATALOG.find(item => item.id === type) ?? BLOCK_CATALOG[0];
}

export function normalizeBlockType(value: unknown): BlockTypeId | undefined {
  return typeof value === "string" && BLOCK_CATALOG.some(item => item.id === value)
    ? value as BlockTypeId
    : undefined;
}
