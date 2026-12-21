<script lang="ts">
	import { categoryById, type Element } from '#lib/data/elements.js';

	interface Props {
		element: Element;
		compact?: boolean;
		color?: string;
		background?: string;
	}

	let { element, compact = false, color, background }: Props = $props();
	const shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
	let shells = $derived(element.shells.filter((count) => count > 0));

	function radius(index: number) {
		return shells.length === 1 ? 112 : 63 + (index / (shells.length - 1)) * 93;
	}

	function electronPosition(shell: number, electron: number, count: number) {
		const angle = (electron / count) * Math.PI * 2 - Math.PI / 2 + shell * 0.38;
		return { x: 180 + Math.cos(angle) * radius(shell), y: 180 + Math.sin(angle) * radius(shell) };
	}
</script>

<figure
	class="w-full"
	style:--element-color={color ?? categoryById[element.category].color}
	style:--element-bg={background ?? categoryById[element.category].background}
>
	<svg
		class="mx-auto block h-auto w-[min(100%,360px)] overflow-visible"
		viewBox="0 0 360 360"
		role="img"
		aria-label={`${element.name} has ${element.number} electrons distributed across ${shells.length} shells: ${shells.join(', ')}.`}
	>
		<title>{element.name} electron shells</title>
		{#each shells as count, shell}
			<circle
				class="fill-none stroke-muted stroke-[0.9] [stroke-opacity:0.42]"
				cx="180"
				cy="180"
				r={radius(shell)}
			/>
			{#each Array.from({ length: count }) as _, electron}
				{@const position = electronPosition(shell, electron, count)}
				<circle
					class="fill-(--element-color)"
					cx={position.x}
					cy={position.y}
					r={shells.length > 5 ? 2.8 : 3.4}
				/>
			{/each}
		{/each}
		<circle
			class="fill-(--element-bg) stroke-(--element-color) stroke-1"
			cx="180"
			cy="180"
			r="39"
		/>
		<text
			class="fill-(--element-color) font-display text-[31px] font-semibold"
			x="180"
			y="183"
			text-anchor="middle">{element.symbol}</text
		>
		<text class="fill-muted font-sans text-[9px]" x="180" y="202" text-anchor="middle"
			>{element.number} protons</text
		>
	</svg>
	{#if !compact}
		<div class="mt-1 flex flex-wrap justify-center gap-1.5" aria-label="Electrons per shell">
			{#each shells as count, index}
				<span
					class="inline-flex items-center gap-[7px] rounded-[5px] bg-raised px-2 py-[5px] text-xs"
					><span class="text-muted">{shellNames[index] ?? index + 1}</span><strong
						class="font-medium text-ink tabular-nums">{count}</strong
					></span
				>
			{/each}
		</div>
		<figcaption class="mx-auto mt-[13px] max-w-[32ch] text-center text-xs leading-[1.6] text-muted">
			A simplified shell model. Electron positions are illustrative.
		</figcaption>
	{/if}
</figure>
