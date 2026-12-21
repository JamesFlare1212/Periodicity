import { createContext } from 'react';

export const Comparison = createContext<{
	numbers: number[];
	remember: (numbers: number[]) => void;
}>({ numbers: [], remember: () => undefined });
