import { classes } from '#lib/components/shared/classes.js';
import { categoryColors } from '#lib/data/metadata.js';
import type { MolarMassResult } from '#lib/chemistry/formula.js';

import { massFormat, countFormat, atomicMassFormat } from './presentation.js';
export default function CompositionTable({ result }: { result: MolarMassResult }) {
	const row =
		'max-md:grid max-md:grid-cols-2 max-md:gap-x-5 max-md:gap-y-4 max-md:p-5 md:*:px-4 md:*:py-5.5 xl:*:px-6';
	const valueCell =
		'max-md:before:mb-1.5 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted max-md:before:content-[attr(data-label)]';

	return (
		<section className="mt-9" aria-labelledby="composition-heading">
			<div className="mb-4.5 flex items-baseline justify-between gap-4 max-md:block">
				<h2 className="text-xl font-semibold tracking-[-0.03em]" id="composition-heading">
					Elemental composition
				</h2>
				<p
					data-composition-name=""
					className="min-h-[1.6em] text-sm leading-[1.6] wrap-anywhere text-muted max-md:mt-2"
				>
					Composition of {result.formula}
				</p>
			</div>
			<div className="panel overflow-hidden">
				<table className="composition-table w-full text-left text-sm tabular-nums max-md:block">
					<caption className="sr-only">
						Elemental composition of {result.formula}: atom counts, atomic mass, total mass
						contribution, and percentage by mass
					</caption>
					<thead className="bg-raised text-label text-muted max-md:hidden">
						<tr className="*:px-6 *:py-4.5 *:text-left *:font-normal max-xl:*:px-4">
							<th scope="col">Element</th>
							<th scope="col">Atoms</th>
							<th scope="col">
								Atomic mass <span className="text-2xs">(u)</span>
							</th>
							<th scope="col">
								Contribution <span className="text-2xs">(g/mol)</span>
							</th>
							<th scope="col">Mass percentage</th>
						</tr>
					</thead>
					<tbody className="max-md:block">
						{result.composition.map((entry) => {
							const palette = categoryColors(entry.element.category);
							return (
								<tr
									key={entry.element.symbol}
									className={classes(
										row,
										'hover:bg-raised max-md:border-b max-md:border-border md:*:border-b md:*:border-border'
									)}
									style={{ '--element-color': palette.color, '--element-bg': palette.background }}
								>
									<th className="text-left font-normal max-md:col-span-full" scope="row">
										<a
											className="group/element flex w-fit items-center gap-3.5 rounded-sm"
											href={`/element/${entry.element.number}/`}
										>
											<span
												data-symbol=""
												className="flex size-12.5 shrink-0 items-center justify-center rounded-lg border border-[color-mix(in_srgb,var(--element-color)_30%,var(--color-border))] bg-(--element-bg) font-display text-2xl font-medium text-(--element-color)"
											>
												{entry.element.symbol}
											</span>
											<span className="text-[15px] leading-normal group-hover/element:underline group-hover/element:underline-offset-4">
												<span data-name="">{entry.element.name}</span>{' '}
												<span data-number="" className="block text-xs text-muted">
													Atomic number {entry.element.number}
												</span>
											</span>
										</a>
									</th>
									<td className={valueCell} data-label="Atoms">
										{countFormat.format(entry.count)}
									</td>
									<td className={valueCell} data-label="Atomic mass (u)">
										{atomicMassFormat.format(entry.element.atomicMass)}
									</td>
									<td className={valueCell} data-label="Contribution (g/mol)">
										{massFormat.format(entry.mass)}
									</td>
									<td className={classes(valueCell, 'md:w-[23%]')} data-label="Mass percentage">
										<div className="mb-2">
											<span data-percentage="">{entry.percentage.toFixed(2)}</span>
											<span className="ml-0.5 text-muted">%</span>
										</div>
										<div
											className="h-[5px] overflow-hidden rounded-sm bg-canvas"
											aria-hidden="true"
										>
											<span
												className="block h-full w-(--share) rounded-[inherit] bg-(--element-color)"
												data-share=""
												style={{ '--share': `${entry.percentage}%` }}
											/>
										</div>
									</td>
								</tr>
							);
						})}
					</tbody>
					<tfoot className="bg-raised font-medium max-md:block">
						<tr className={row}>
							<th className="text-left font-medium max-md:col-span-full" scope="row">
								Total
							</th>
							<td className={valueCell} data-label="Atoms">
								{countFormat.format(result.totalAtoms)}
							</td>
							<td className="text-muted max-md:hidden" aria-label="Atomic masses are not summed">
								—
							</td>
							<td className={valueCell} data-label="Molar mass (g/mol)">
								{massFormat.format(result.totalMass)}
							</td>
							<td className={valueCell} data-label="Mass percentage">
								100.00%
							</td>
						</tr>
					</tfoot>
				</table>
			</div>
		</section>
	);
}
