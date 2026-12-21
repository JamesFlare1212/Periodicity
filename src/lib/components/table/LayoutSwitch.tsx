import Icon from '#lib/components/shared/Icon.js';

export default function LayoutSwitch({
	value,
	onChange
}: {
	value: 'grid' | 'table';
	onChange: (value: 'grid' | 'table') => void;
}) {
	const layouts = [
		{ id: 'grid', label: 'Grid view' },
		{ id: 'table', label: 'Periodic table view' }
	] as const;

	return (
		<div
			className="flex shrink-0 rounded-[7px] border border-border p-0.5"
			role="group"
			aria-label="Element layout"
		>
			{layouts.map((layout) => (
				<button
					key={layout.id}
					className="grid size-11 place-items-center rounded-sm text-muted aria-pressed:bg-accent-soft aria-pressed:text-accent"
					type="button"
					aria-label={layout.label}
					aria-pressed={value === layout.id}
					onClick={() => onChange(layout.id)}
				>
					<Icon name={layout.id} size={17} />
				</button>
			))}
		</div>
	);
}
