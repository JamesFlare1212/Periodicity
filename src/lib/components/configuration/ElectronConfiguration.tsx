import { notationParts, superscript } from './notation.js';
export default function ElectronConfiguration({ configuration }: { configuration: string }) {
	return notationParts(configuration).map((part, index) =>
		typeof part === 'string' ? (
			part
		) : (
			<span key={index} className="whitespace-nowrap">
				<span aria-hidden="true">
					{part.name}
					<sup className={superscript}>{part.count}</sup>
				</span>
				<span className="sr-only select-none">
					{part.name}, {part.count} electrons;
				</span>
			</span>
		)
	);
}
