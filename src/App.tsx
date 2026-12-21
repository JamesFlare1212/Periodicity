import { directoryPath } from '#lib/app/paths.js';
import type { Page } from '#lib/app/routes.js';
import Layout from './Layout.js';

export default function App({ page }: { page: Page }) {
	return <Layout pathname={directoryPath(page.url.pathname)}>{page.content}</Layout>;
}
