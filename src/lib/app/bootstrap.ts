import { restoreTheme } from './theme.js';
import { needsInitialView } from './view-state.js';
import { beginInitialView } from './initial-view.js';

restoreTheme();
if (location.search && needsInitialView(new URL(location.href))) {
	beginInitialView();
}
