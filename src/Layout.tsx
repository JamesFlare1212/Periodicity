import { useState, useLayoutEffect, type ReactNode } from 'react';
import Icon, { type IconName } from '#lib/components/shared/Icon.js';
import { restoreTheme, saveTheme, type Theme } from '#lib/app/theme.js';

export default function Layout({ children, pathname }: { children: ReactNode; pathname: string }) {
	const [theme, setTheme] = useState<Theme>('dark');
	useLayoutEffect(() => setTheme(restoreTheme()), []);
	function toggleTheme() {
		const next = theme === 'dark' ? 'light' : 'dark';
		setTheme(next);
		saveTheme(next);
	}
	const navigation: { href: string; label: string; icon: IconName }[] = [
		{ href: '/', label: 'Explore', icon: 'table' },
		{ href: '/trends/', label: 'Trends', icon: 'chart' },
		{ href: '/compare/', label: 'Compare', icon: 'compare' }
	];

	return (
		<>
			<a
				className="fixed top-2 left-2 z-100 -translate-y-[160%] rounded-lg bg-accent px-5 py-3 text-on-accent focus:translate-y-0"
				href="#main"
			>
				Skip to content
			</a>
			<header className="border-b border-border">
				<div className="m-auto flex min-h-21.5 max-w-page items-center justify-between gap-6 px-11 max-lg:px-6 max-md:min-h-29 max-md:flex-wrap max-md:gap-2.5 max-md:px-4 max-md:pt-[15px] max-md:pb-2.5">
					<a
						className="flex items-center gap-[11px] font-display text-[25px] font-semibold tracking-[-0.055em] max-md:text-[23px]"
						href="/"
						aria-label="Periodicity home"
					>
						<img className="block shrink-0" src="/favicon.ico" width="28" height="28" alt="" />
						<span>
							periodicity<span className="text-accent">.</span>
						</span>
					</a>
					<nav
						className="flex items-center gap-1.5 max-md:order-3 max-md:w-full max-md:gap-2 max-[361px]:gap-1"
						aria-label="Main navigation"
					>
						{navigation.map((item) => (
							<a
								key={item.href}
								className="flex min-h-11 items-center gap-2 rounded-[7px] px-[17px] py-2.5 text-sm text-muted hover:bg-surface hover:text-ink data-[active=true]:bg-accent-soft data-[active=true]:text-accent max-md:flex-1 max-md:justify-center max-md:px-3 max-md:py-2 max-[361px]:gap-1.5 max-[361px]:px-1.5"
								href={item.href}
								data-active={
									item.href === '/'
										? pathname === '/' || pathname.startsWith('/element/')
										: pathname.startsWith(item.href)
								}
								aria-current={
									item.href === '/'
										? pathname === '/'
											? 'page'
											: undefined
										: pathname.startsWith(item.href)
											? 'page'
											: undefined
								}
							>
								<Icon name={item.icon} size={17} />
								{item.label}
							</a>
						))}
					</nav>
					<div className="flex items-center gap-4.5 max-md:gap-1">
						<a
							className="flex min-h-11 min-w-11 items-center justify-center gap-[9px] text-label text-muted hover:text-accent data-[active=true]:text-accent"
							data-active={pathname.startsWith('/calculator/')}
							href="/calculator/"
							aria-label="Molecular mass calculator"
						>
							<Icon name="flask" size={18} />
							<span className="max-lg:hidden">Mass calculator</span>
						</a>
						<span className="h-[23px] w-px bg-border max-md:hidden" />
						<button
							className="theme-toggle icon-button border-0 text-muted"
							onClick={toggleTheme}
							aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} appearance`}
						>
							<Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
						</button>
					</div>
				</div>
			</header>
			<main className="initializing:invisible! initializing:**:invisible!" id="main" tabIndex={-1}>
				{children}
			</main>
			<footer className="m-auto flex max-w-page justify-between gap-6 border-t border-border px-11 pt-6 pb-7.5 text-xs text-muted max-lg:px-6 max-lg:py-5 max-md:flex-col max-md:gap-1 max-md:px-4 initializing:invisible! initializing:**:invisible!">
				<div className="flex items-center gap-6 max-md:justify-between max-md:gap-3">
					<span className="font-display text-[15px] font-medium text-ink">periodicity.</span>
					<span className="max-md:text-2xs">A little curiosity goes a long way.</span>
				</div>
				<div className="flex items-center gap-6 max-md:justify-between max-md:gap-3">
					<a
						className="flex min-h-11 items-center gap-1.5 hover:text-accent"
						href="https://github.com/JamesFlare1212/Periodicity"
						target="_blank"
						rel="noreferrer"
					>
						Open source <Icon name="external" size={13} />
					</a>
					<a
						className="flex min-h-11 items-center gap-1.5 hover:text-accent"
						href="https://github.com/Bowserinator/Periodic-Table-JSON"
						target="_blank"
						rel="noreferrer"
					>
						Element data <Icon name="external" size={13} />
					</a>
				</div>
			</footer>
		</>
	);
}
