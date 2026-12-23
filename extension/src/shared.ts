declare const __API__: string;
export const API = __API__;
export type Pending = { url: string; page: string };
export type Scan = { id: string; fileName?: string; status: string; progress?: number; stage?: string; error?: string | null; score: number | null; category: "LOW" | "NEEDS_REVIEW" | "HIGH" | null; isDemo: boolean; findings?: { title: string; detail: string }[] | null; createdAt?: string };
export const LABEL = { LOW: "Low indication", NEEDS_REVIEW: "Needs review", HIGH: "High indication" } as const;
