import { Fragment } from 'react';
import { classes } from '#lib/components/shared/classes.js';
import ElectronConfiguration from '#lib/components/configuration/ElectronConfiguration.js';
import Icon from '#lib/components/shared/Icon.js';
import {
	getDifferingOrbitals,
	getElectronConfiguration,
	orbitalNotation
} from '#lib/chemistry/electron-configuration.js';
import { categoryById, getCategoryLabel, type Element } from '#lib/data/elements.js';
import { formatNumber } from '#lib/data/format.js';

export default function PropertyComparison({ selected }: { selected: Element[] }) {
	const propertyColumn = 'md:w-[195px] xl:w-57.5';
	const gridRow =
		'max-md:grid max-md:grid-cols-[repeat(var(--columns),minmax(0,1fr))] max-md:gap-3 max-md:px-4.5 max-md:py-3.5 max-[441px]:gap-x-2 max-[441px]:px-3.5 md:*:px-4 md:*:py-4.5 xl:*:px-5.5';
	const configurations = new Map(
		selected.map((element) => [element.number, getElectronConfiguration(element)])
	);
	const differingOrbitals = getDifferingOrbitals([...configurations.values()]);
	function fullConfiguration(element: Element) {
		const result = configurations.get(element.number);
		return result?.status === 'available' ? result.full : 'Not available';
	}
	function configurationCells(element: Element) {
		const result = configurations.get(element.number);
		return result?.status === 'available'
			? result.orbitals.map((orbital) => {
					const different = differingOrbitals.has(`${orbital.n}${orbital.subshell}`);
					return (
						<Fragment key={`${orbital.n}${orbital.subshell}`}>
							<span
								className="inline-block rounded-sm px-[3px] py-0 whitespace-nowrap data-[different=true]:bg-accent-soft data-[different=true]:font-semibold data-[different=true]:text-accent"
								data-different={different}
							>
								<ElectronConfiguration configuration={orbitalNotation(orbital)} />
								{different && <span className="sr-only">Differs across selected elements.</span>}
							</span>{' '}
						</Fragment>
					);
				})
			: 'Not available';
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

	return (
		<section className="property-comparison mt-9" aria-labelledby="properties-heading">
			<div className="mb-4.5 flex items-baseline justify-between gap-3 max-md:block">
				<h2
					className="text-xl font-semibold tracking-[-0.03em]"
					id="properties-heading"
					tabIndex={-1}
				>
					Side by side
				</h2>
				<p className="text-sm text-muted max-md:mt-2 max-md:leading-[1.6]">
					{selected.length === 1
						? 'Add another element to see how its properties compare.'
						: 'Same properties. Different possibilities.'}
				</p>
			</div>
			<div className="panel overflow-hidden">
				<table
					className="w-full table-fixed text-left text-sm wrap-anywhere max-md:block"
					style={{ '--columns': selected.length }}
				>
					<caption className="sr-only">
						Properties of {selected.map((element) => element.name).join(', ')}
					</caption>
					<thead className="bg-raised max-xl:text-label max-md:hidden">
						<tr className="*:px-5.5 *:py-5.5 *:text-left max-xl:*:px-4">
							<th className={classes(propertyColumn, 'font-normal text-muted')} scope="col">
								Property
							</th>
							{selected.map((element) => (
								<th
									key={element.number}
									className="font-medium text-(--element-color)"
									scope="col"
									style={{ '--element-color': categoryById[element.category].color }}
								>
									<span className="mr-2 inline-block font-display text-xl font-semibold max-xl:mr-0 max-xl:mb-1 max-xl:block">
										{element.symbol}
									</span>{' '}
									{element.name}
								</th>
							))}
						</tr>
					</thead>
					{sections.map((section) => (
						<tbody key={section.title} className="max-md:block">
							<tr className="max-md:block max-md:border-t max-md:border-border max-md:bg-raised max-md:p-4.5 max-[441px]:px-3.5">
								<th
									className="text-left font-semibold md:border-t md:border-border md:bg-[color-mix(in_srgb,var(--color-raised)_45%,var(--color-surface))] md:px-4 md:pt-5.5 md:pb-4 xl:px-5.5"
									colSpan={selected.length + 1}
									scope="colgroup"
								>
									{section.title}
								</th>
							</tr>
							{section.rows.map((row) => (
								<tr
									key={row.label}
									className={classes(
										gridRow,
										'hover:bg-raised max-md:border-b max-md:border-border md:*:border-b md:*:border-border'
									)}
								>
									<th
										className={classes(
											propertyColumn,
											'text-left font-normal text-muted max-md:col-span-full max-md:text-label'
										)}
										scope="row"
									>
										{row.label}
									</th>
									{selected.map((element) => {
										const value = row.value(element);
										return (
											<td
												key={element.number}
												className="tabular-nums data-[unavailable=true]:text-muted max-md:flex max-md:flex-col max-md:gap-1.5 max-md:text-label max-[441px]:text-xs md:data-[unavailable=true]:text-label"
												data-unavailable={value === 'Not available'}
											>
												<span
													className="font-display text-sm font-semibold text-(--element-color) md:hidden"
													style={{ '--element-color': categoryById[element.category].color }}
												>
													{element.symbol}
												</span>
												<span
													className="data-[full-configuration=true]:leading-[2]"
													data-full-configuration={row.format === 'electron-configuration'}
												>
													{row.format === 'electron-configuration'
														? configurationCells(element)
														: value}
												</span>
											</td>
										);
									})}
								</tr>
							))}
						</tbody>
					))}
					<tfoot className="max-md:block">
						<tr className={classes(gridRow, 'max-md:gap-y-2')}>
							<th
								className={classes(
									propertyColumn,
									'text-left font-normal text-muted max-md:col-span-full max-md:mb-1'
								)}
								scope="row"
							>
								Explore further
							</th>
							{selected.map((element) => (
								<td key={element.number}>
									<a
										className="inline-flex min-h-11 items-center gap-[7px] text-accent hover:underline hover:underline-offset-4 max-md:flex-wrap max-md:text-label"
										href={`/element/${element.number}/`}
									>
										View {element.name}
										<Icon name="arrow-right" size={16} />
									</a>
								</td>
							))}
						</tr>
					</tfoot>
				</table>
			</div>
			<p className="mt-4 max-w-[90ch] text-label leading-[1.7] text-muted max-md:text-xs">
				Temperatures are in kelvin. Missing measurements are shown as “Not available”; they are
				never treated as zero. Atomic masses for elements without stable isotopes use a
				representative isotope.
			</p>
		</section>
	);
}
