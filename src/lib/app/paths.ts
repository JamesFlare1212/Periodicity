const sections = {
	'/': 'Explore',
	'/trends/': 'Trends',
	'/compare/': 'Compare',
	'/calculator/': 'Calculator'
} as const;

export const sectionPaths = Object.keys(sections);

export function directoryPath(pathname: string) {
	const directory = pathname.replace(/\/index\.html$/, '/');
	return directory.endsWith('/') ? directory : directory + '/';
}

export function matchPage(input: string) {
	const pathname = directoryPath(input);
	if (Object.hasOwn(sections, pathname))
		return { name: sections[pathname as keyof typeof sections] };
	const match = /^\/element\/([1-9]\d{0,2})\/$/.exec(pathname);
	if (match && Number(match[1]) <= 118)
		return { name: 'ElementDetails' as const, number: Number(match[1]) };
	return null;
}

export function fragmentPath(version: string, path: string, partial = false) {
	return `/_app/views/${version}${directoryPath(path)}${partial ? 'slots' : 'view'}.json`;
}
