import { createContext } from 'svelte';

export const [getComparison, setComparison] = createContext<{ numbers: number[] }>();
