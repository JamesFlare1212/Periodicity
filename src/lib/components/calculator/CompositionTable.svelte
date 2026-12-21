<script lang="ts">
	import { categoryColors } from '#lib/data/metadata.js';
	import type { MolarMassResult } from '#lib/chemistry/formula.js';

	let {
		result,
		massFormat,
		countFormat
	}: {
		result: MolarMassResult;
		massFormat: Intl.NumberFormat;
		countFormat: Intl.NumberFormat;
	} = $props();

	const atomicMassFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 });
	const row =
		'max-md:grid max-md:grid-cols-2 max-md:gap-x-5 max-md:gap-y-4 max-md:p-5 md:*:px-4 md:*:py-5.5 xl:*:px-6';
	const valueCell =
		'max-md:before:mb-1.5 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted max-md:before:content-[attr(data-label)]';
</script>

<section class="mt-9" aria-labelledby="composition-heading">
	<div class="mb-4.5 flex items-baseline justify-between gap-4 max-md:block">
		<h2 class="text-xl font-semibold tracking-[-0.03em]" id="composition-heading">
			Elemental composition
		</h2>
		<p class="min-h-[1.6em] text-sm leading-[1.6] wrap-anywhere text-muted max-md:mt-2">
			Composition of {result.formula}
		</p>
	</div>
	<div class="panel overflow-hidden">
		<table class="composition-table w-full text-left text-sm tabular-nums max-md:block">
			<caption class="sr-only">
				Elemental composition of {result.formula}: atom counts, atomic mass, total mass
				contribution, and percentage by mass
			</caption>
			<thead class="bg-raised text-label text-muted max-md:hidden">
				<tr class="*:px-6 *:py-4.5 *:text-left *:font-normal max-xl:*:px-4">
					<th scope="col">Element</th>
					<th scope="col">Atoms</th>
					<th scope="col">Atomic mass <span class="text-2xs">(u)</span></th>
					<th scope="col">Contribution <span class="text-2xs">(g/mol)</span></th>
					<th scope="col">Mass percentage</th>
				</tr>
			</thead>
			<tbody class="max-md:block">
				{#each result.composition as entry (entry.element.symbol)}
					{@const palette = categoryColors(entry.element.category)}
					<tr
						class={[
							row,
							'hover:bg-raised max-md:border-b max-md:border-border md:*:border-b md:*:border-border'
						]}
						style:--element-color={palette.color}
						style:--element-bg={palette.background}
					>
						<th class="text-left font-normal max-md:col-span-full" scope="row">
							<a
								class="group/element flex w-fit items-center gap-3.5 rounded-sm"
								href={`/element/${entry.element.number}/`}
							>
								<span
									class="flex size-12.5 shrink-0 items-center justify-center rounded-lg border border-[color-mix(in_srgb,var(--element-color)_30%,var(--color-border))] bg-(--element-bg) font-display text-2xl font-medium text-(--element-color)"
								>
									{entry.element.symbol}
								</span>
								<span
									class="text-[15px] leading-normal group-hover/element:underline group-hover/element:underline-offset-4"
								>
									{entry.element.name}
									<span class="block text-xs text-muted">Atomic number {entry.element.number}</span>
								</span>
							</a>
						</th>
						<td class={valueCell} data-label="Atoms">{countFormat.format(entry.count)}</td>
						<td class={valueCell} data-label="Atomic mass (u)"
							>{atomicMassFormat.format(entry.element.atomicMass)}</td
						>
						<td class={valueCell} data-label="Contribution (g/mol)"
							>{massFormat.format(entry.mass)}</td
						>
						<td class={[valueCell, 'md:w-[23%]']} data-label="Mass percentage">
							<div class="mb-2">
								{entry.percentage.toFixed(2)}<span class="ml-0.5 text-muted">%</span>
							</div>
							<div class="h-[5px] overflow-hidden rounded-sm bg-canvas" aria-hidden="true">
								<span
									class="block h-full w-(--share) rounded-[inherit] bg-(--element-color)"
									style:--share={`${entry.percentage}%`}
								></span>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
			<tfoot class="bg-raised font-medium max-md:block">
				<tr class={row}>
					<th class="text-left font-medium max-md:col-span-full" scope="row">Total</th>
					<td class={valueCell} data-label="Atoms">{countFormat.format(result.totalAtoms)}</td>
					<td class="text-muted max-md:hidden" aria-label="Atomic masses are not summed">—</td>
					<td class={valueCell} data-label="Molar mass (g/mol)"
						>{massFormat.format(result.totalMass)}</td
					>
					<td class={valueCell} data-label="Mass percentage">100.00%</td>
				</tr>
			</tfoot>
		</table>
	</div>
</section>
