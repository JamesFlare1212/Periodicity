export const superscript = 'static align-super text-[0.65em] leading-0';
export const coreStyle = 'mr-[0.25em] inline-block whitespace-nowrap data-[core=true]:text-ink';
export const notationStyle =
	'font-display text-[26px] leading-[1.8] font-medium wrap-anywhere text-(--configuration-color) max-sm:text-[22px]';

export const configurationHeadings = {
	short: 'Short electron configuration',
	full: 'Full electron configuration',
	shell: 'Grouped by principal shell'
};

export function notationParts(configuration: string) {
	return (configuration || 'Not available')
		.split(/(\d[spdf]\d+)/g)
		.filter(Boolean)
		.map((part) => {
			const orbital = part.match(/^(\d[spdf])(\d+)$/);
			return orbital ? { name: orbital[1], count: orbital[2] } : part;
		});
}
