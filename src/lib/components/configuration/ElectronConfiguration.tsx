import { Fragment } from 'react';

export default function ElectronConfiguration({ configuration }: { configuration: string }) {
	const parts = configuration.split(/(\d[spdf]\d+)/g);

	return configuration
		? parts.map((part, index) => {
				const orbital = part.match(/^(\d[spdf])(\d+)$/);
				return (
					<Fragment key={index}>
						{orbital ? (
							<span className="whitespace-nowrap">
								<span aria-hidden="true">
									{orbital[1]}
									<sup className="static align-super text-[0.65em] leading-0">{orbital[2]}</sup>
								</span>
								<span className="sr-only select-none">
									{orbital[1]}, {orbital[2]} electrons;
								</span>
							</span>
						) : (
							part
						)}
					</Fragment>
				);
			})
		: 'Not available';
}
