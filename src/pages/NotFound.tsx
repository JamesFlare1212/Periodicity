import Icon from '#lib/components/shared/Icon.js';

export default function NotFound({ status = 404 }: { status?: number }) {
	return (
		<div className="page-shell flex min-h-[65dvh] flex-col items-start justify-center gap-5">
			<Icon className="text-accent" name="atom" size={60} />
			<p className="text-muted">{status}</p>
			<h1 className="page-heading max-w-[650px]">
				{status === 404 ? 'This element of the site is missing.' : 'The page could not be loaded.'}
			</h1>
			<p className="text-muted">
				{status === 404
					? 'Explore the periodic table to find what you’re looking for.'
					: 'Reload the page or return to the periodic table.'}
			</p>
			<a href="/" className="button button-primary">
				Explore the elements <Icon name="arrow-right" size={18} />
			</a>
		</div>
	);
}
