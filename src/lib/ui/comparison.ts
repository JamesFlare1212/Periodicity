import { createContext } from 'svelte';

// Per layout, never shared between SSR requests. The compare route owns the selection.
export const [getComparison, setComparison] = createContext<{ numbers: number[] }>();
