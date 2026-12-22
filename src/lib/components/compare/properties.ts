import {
	getDifferingOrbitals,
	getElectronConfiguration,
	type Orbital
} from '#lib/chemistry/electron-configuration.js';
import { getCategoryLabel, type Element } from '#lib/data/catalog.js';
import { formatNumber } from '#lib/data/format.js';
export const orbitalStyle =
	'inline-block rounded-sm px-[3px] py-0 whitespace-nowrap data-[different=true]:bg-accent-soft data-[different=true]:font-semibold data-[different=true]:text-accent';
export const differingDescription = 'Differs across selected elements.';

export function comparisonData(selected: Element[]) {
	const configurations = new Map(
		selected.map((element) => [element.number, getElectronConfiguration(element)])
	);
	const differingOrbitals = getDifferingOrbitals([...configurations.values()]);
	function fullConfiguration(element: Element) {
		const result = configurations.get(element.number);
		return result?.status === 'available' ? result.full : 'Not available';
	}
	function numeric(value: number | null | undefined, unit = '') {
		return formatNumber(value, {
			locale: 'en-US',
			maximumFractionDigits: 4,
			smallValueMaximumFractionDigits: 7,
			smallValueThreshold: 0.01,
			missing: 'Not available',
			unit
		});
	}
	const sections: {
		title: string;
		rows: {
			label: string;
			value: (element: Element) => string;
			format?: 'electron-configuration';
		}[];
	}[] = [
		{
			title: 'At a glance',
			rows: [
				{ label: 'Atomic number', value: (element) => String(element.number) },
				{ label: 'Atomic mass', value: (element) => numeric(element.atomicMass, 'u') },
				{ label: 'Element family', value: (element) => getCategoryLabel(element.category) },
				{ label: 'Period', value: (element) => String(element.period) },
				{ label: 'Group', value: (element) => numeric(element.group) },
				{ label: 'Recorded standard state', value: (element) => element.phase || 'Not available' }
			]
		},
		{
			title: 'Atomic structure',
			rows: [
				{
					label: 'Full electron configuration',
					format: 'electron-configuration',
					value: fullConfiguration
				},
				{
					label: 'Electrons per shell',
					value: (element) => element.shells?.join(', ') || 'Not available'
				},
				{
					label: 'Electronegativity',
					value: (element) => numeric(element.electronegativity, '(Pauling)')
				},
				{
					label: 'First ionization energy',
					value: (element) => numeric(element.ionizationEnergy, 'kJ/mol')
				},
				{
					label: 'Electron affinity',
					value: (element) => numeric(element.electronAffinity, 'kJ/mol')
				},
				{ label: 'Atomic radius', value: (element) => numeric(element.atomicRadius, 'pm') }
			]
		},
		{
			title: 'Physical properties',
			rows: [
				{ label: 'Density', value: (element) => numeric(element.density, 'g/cm³') },
				{ label: 'Melting point', value: (element) => numeric(element.meltingPoint, 'K') },
				{ label: 'Boiling point', value: (element) => numeric(element.boilingPoint, 'K') },
				{
					label: 'Molar heat capacity',
					value: (element) => numeric(element.molarHeat, 'J/(mol·K)')
				},
				{ label: 'Bonding type', value: (element) => element.bondingType || 'Not available' }
			]
		}
	];

	function differs(orbital: Orbital) {
		return differingOrbitals.has(`${orbital.n}${orbital.subshell}`);
	}
	return { sections, configurations, differs };
}
