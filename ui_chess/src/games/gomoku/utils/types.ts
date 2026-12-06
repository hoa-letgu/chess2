import type { Cell } from './checkWin';
export type Board=Cell[][];
export type Player=Exclude<Cell,null>;
