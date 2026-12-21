import { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Navigation } from './navigation.js';
import { createViewLinkWriter, type ViewLinkWriter } from './view-link.js';

export function usePageState<T>(url: URL, read: (parameters: URLSearchParams) => T) {
	const initial = useMemo(() => read(url.searchParams), [url, read]);
	const [local, setLocal] = useState<{ url: URL; value: T } | null>(null);
	const view = local?.url === url ? local.value : initial;
	const latest = useRef(view);
	useLayoutEffect(() => {
		latest.current = view;
	}, [view]);
	const update = useCallback(
		(value: T) => {
			latest.current = value;
			setLocal({ url, value });
		},
		[url]
	);
	return [view, update, latest] as const;
}

export function useViewLink(url: URL, failureMessage?: string) {
	const { replaceView } = useContext(Navigation);
	const [notice, setNotice] = useState('');
	const writer = useRef<ViewLinkWriter | null>(null);

	useLayoutEffect(() => {
		setNotice('');
		const active = createViewLinkWriter(replaceView, setNotice, { failureMessage });
		writer.current = active;
		return () => {
			active.dispose();
			writer.current = null;
		};
	}, [url, replaceView, failureMessage]);

	const write = useCallback((url: URL) => writer.current?.(url) ?? Promise.resolve(false), []);
	const invalidate = useCallback(() => writer.current?.invalidate(), []);
	return { notice, setNotice, write, invalidate };
}
