export function classes(...values: (string | false | undefined | null)[]) {
	return values.filter(Boolean).join(' ');
}
