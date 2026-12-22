import { Fragment, useContext } from 'react';
import { NavigationFragment } from '#lib/app/fragment.js';
import { classes } from '#lib/components/shared/classes.js';
import ElectronConfiguration from '#lib/components/configuration/ElectronConfiguration.js';
import Icon from '#lib/components/shared/Icon.js';
import { orbitalNotation } from '#lib/chemistry/electron-configuration.js';
import { categoryById, type Element } from '#lib/data/catalog.js';
import { comparisonData, orbitalStyle, differingDescription } from './properties.js';
export default function PropertyComparison({ selected: items }: { selected: Element[] }) {
	const compact = useContext(NavigationFragment);
	const selected = compact ? items.slice(0, 1) : items;
	const propertyColumn = 'md:w-[195px] xl:w-57.5';
	const gridRow =
		'max-md:grid max-md:group-data-[columns=1]/compare:grid-cols-1 max-md:group-data-[columns=2]/compare:grid-cols-2 max-md:group-data-[columns=3]/compare:grid-cols-3 max-md:group-data-[columns=4]/compare:grid-cols-4 max-md:gap-3 max-md:px-4.5 max-md:py-3.5 max-[441px]:gap-x-2 max-[441px]:px-3.5 md:*:px-4 md:*:py-4.5 xl:*:px-5.5';
	const { sections, configurations, differs } = comparisonData(selected);
	function configurationCells(element: Element) {
		const result = configurations.get(element.number);
		return result?.status === 'available'
			? result.orbitals.map((orbital) => {
					const different = differs(orbital);
					return (
						<Fragment key={`${orbital.n}${orbital.subshell}`}>
							<span className={orbitalStyle} data-different={different}>
								<ElectronConfiguration configuration={orbitalNotation(orbital)} />
								{different && <span className="sr-only">{differingDescription}</span>}
							</span>{' '}
						</Fragment>
					);
				})
			: 'Not available';
	}
	return (
		<section
			data-expand-rows={compact ? '' : undefined}
			className="property-comparison mt-9"
			aria-labelledby="properties-heading"
		>
			<div className="mb-4.5 flex items-baseline justify-between gap-3 max-md:block">
				<h2
					className="text-xl font-semibold tracking-[-0.03em]"
					id="properties-heading"
					tabIndex={-1}
				>
					Side by side
				</h2>
				<p data-helper="" className="text-sm text-muted max-md:mt-2 max-md:leading-[1.6]">
					{selected.length === 1
						? 'Add another element to see how its properties compare.'
						: 'Same properties. Different possibilities.'}
				</p>
			</div>
			<div className="panel overflow-hidden">
				<table
					className="group/compare w-full table-fixed text-left text-sm wrap-anywhere max-md:block"
					data-columns={selected.length}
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
									<span data-name="">{element.name}</span>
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
							{(compact ? sections[0].rows.slice(0, 1) : section.rows).map((row) => (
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
										<span>View {element.name}</span>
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
