export type Way = Record<string, [string, unknown, unknown?][]>;
export type Go = (kind: string, input?: any, draft?: any) => any;
export const DC: Way;
export const CL: Way;
export const LC: { frames: string[]; couplings: number[][]; starts: string[]; qubits: number[]; dials: string[]; account: { pick: string[]; flip: Record<string, boolean>; fault: string }; letters: Record<string, string> };
export const readLabels: (run: any) => number;
export const CITY: Record<string, (go: Go, S: () => any) => Promise<void>>;
export const SLIP: Record<string, { stage: string; kind: string; input: unknown }>;
export const WAYS: Record<string, [string, (go: Go, S: () => any, rest?: (ms: number) => Promise<unknown>) => Promise<void>][]>;
