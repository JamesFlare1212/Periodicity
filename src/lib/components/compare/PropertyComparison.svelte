<script lang="ts">
	import ElectronConfiguration from '#lib/components/configuration/ElectronConfiguration.svelte';
	import Icon from '#lib/components/shared/Icon.svelte';
	import {
		getDifferingOrbitals,
		getElectronConfiguration,
		orbitalNotation
	} from '#lib/chemistry/electron-configuration.js';
	import { categoryById, getCategoryLabel, type Element } from '#lib/data/elements.js';
	import { formatNumber } from '#lib/data/format.js';

	let { selected }: { selected: Element[] } = $props();
	const propertyColumn = 'md:w-[195px] xl:w-57.5';
	const gridRow =
		'max-md:grid max-md:grid-cols-[repeat(var(--columns),minmax(0,1fr))] max-md:gap-3 max-md:px-4.5 max-md:py-3.5 max-[441px]:gap-x-2 max-[441px]:px-3.5 md:*:px-4 md:*:py-4.5 xl:*:px-5.5';
	const configurations = $derived(
		new Map(selected.map((element) => [element.number, getElectronConfiguration(element)]))
	);
	const differingOrbitals = $derived(getDifferingOrbitals([...configurations.values()]));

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
</script>

<section class="property-comparison mt-9" aria-labelledby="properties-heading">
	<div class="mb-4.5 flex items-baseline justify-between gap-3 max-md:block">
		<h2 class="text-xl font-semibold tracking-[-0.03em]" id="properties-heading" tabindex="-1">
			Side by side
		</h2>
		<p class="text-sm text-muted max-md:mt-2 max-md:leading-[1.6]">
			{selected.length === 1
				? 'Add another element to see how its properties compare.'
				: 'Same properties. Different possibilities.'}
		</p>
	</div>
	<div class="panel overflow-hidden">
		<table
			class="w-full table-fixed text-left text-sm wrap-anywhere max-md:block"
			style:--columns={selected.length}
		>
			<caption class="sr-only"
				>Properties of {selected.map((element) => element.name).join(', ')}</caption
			>
			<thead class="bg-raised max-xl:text-label max-md:hidden">
				<tr class="*:px-5.5 *:py-5.5 *:text-left max-xl:*:px-4">
					<th class={[propertyColumn, 'font-normal text-muted']} scope="col">Property</th>
					{#each selected as element}
						<th
							class="font-medium text-(--element-color)"
							scope="col"
							style:--element-color={categoryById[element.category].color}
						>
							<span
								class="mr-2 inline-block font-display text-xl font-semibold max-xl:mr-0 max-xl:mb-1 max-xl:block"
								>{element.symbol}</span
							>
							{element.name}
						</th>
					{/each}
				</tr>
			</thead>
			{#each sections as section}
				<tbody class="max-md:block">
					<tr
						class="max-md:block max-md:border-t max-md:border-border max-md:bg-raised max-md:p-4.5 max-[441px]:px-3.5"
					>
						<th
							class="text-left font-semibold md:border-t md:border-border md:bg-[color-mix(in_srgb,var(--color-raised)_45%,var(--color-surface))] md:px-4 md:pt-5.5 md:pb-4 xl:px-5.5"
							colspan={selected.length + 1}
							scope="colgroup">{section.title}</th
						>
					</tr>
					{#each section.rows as row}
						<tr
							class={[
								gridRow,
								'hover:bg-raised max-md:border-b max-md:border-border md:*:border-b md:*:border-border'
							]}
						>
							<th
								class={[
									propertyColumn,
									'text-left font-normal text-muted max-md:col-span-full max-md:text-label'
								]}
								scope="row">{row.label}</th
							>
							{#each selected as element}
								{@const value = row.value(element)}
								<td
									class="tabular-nums data-[unavailable=true]:text-muted max-md:flex max-md:flex-col max-md:gap-1.5 max-md:text-label max-[441px]:text-xs md:data-[unavailable=true]:text-label"
									data-unavailable={value === 'Not available'}
								>
									<span
										class="font-display text-sm font-semibold text-(--element-color) md:hidden"
										style:--element-color={categoryById[element.category].color}
										>{element.symbol}</span
									>
									<span
										class="data-[full-configuration=true]:leading-[2]"
										data-full-configuration={row.format === 'electron-configuration'}
									>
										{#if row.format === 'electron-configuration'}
											{@const result = configurations.get(element.number)}
											{#if result?.status === 'available'}
												{#each result.orbitals as orbital (`${orbital.n}${orbital.subshell}`)}
													{@const different = differingOrbitals.has(
														`${orbital.n}${orbital.subshell}`
													)}
													<span
														class="inline-block rounded-sm px-[3px] py-0 whitespace-nowrap data-[different=true]:bg-accent-soft data-[different=true]:font-semibold data-[different=true]:text-accent"
														data-different={different}
													>
														<ElectronConfiguration configuration={orbitalNotation(orbital)} />
														{#if different}<span class="sr-only"
																>Differs across selected elements.</span
															>{/if}
													</span>{' '}
												{/each}
											{:else}
												Not available
											{/if}
										{:else}
											{value}
										{/if}
									</span>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			{/each}
			<tfoot class="max-md:block">
				<tr class={[gridRow, 'max-md:gap-y-2']}>
					<th
						class={[
							propertyColumn,
							'text-left font-normal text-muted max-md:col-span-full max-md:mb-1'
						]}
						scope="row">Explore further</th
					>
					{#each selected as element}
						<td
							><a
								class="inline-flex min-h-11 items-center gap-[7px] text-accent hover:underline hover:underline-offset-4 max-md:flex-wrap max-md:text-label"
								href={`/element/${element.number}/`}
								>View {element.name}<Icon name="arrow-right" size={16} /></a
							></td
						>
					{/each}
				</tr>
			</tfoot>
		</table>
	</div>
	<p class="mt-4 max-w-[90ch] text-label leading-[1.7] text-muted max-md:text-xs">
		Temperatures are in kelvin. Missing measurements are shown as “Not available”; they are never
		treated as zero. Atomic masses for elements without stable isotopes use a representative
		isotope.
	</p>
</section>
