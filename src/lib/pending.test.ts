import { describe, expect, it } from 'vitest';
import { createPending } from './pending.svelte.ts';

describe('createPending', () => {
	it('drops a second action while one is in flight', async () => {
		const pending = createPending();
		let release!: () => void;
		let calls = 0;
		const first = pending.run('a', () => {
			calls++;
			return new Promise<void>((resolve) => (release = resolve));
		});
		await pending.run('b', async () => {
			calls++;
		});
		expect(calls).toBe(1);
		expect(pending.busy).toBe(true);
		expect(pending.is('a')).toBe(true);
		release();
		await first;
		expect(pending.busy).toBe(false);
	});

	it('unlocks after a failure', async () => {
		const pending = createPending();
		await expect(
			pending.run('a', async () => {
				throw new Error('refused');
			})
		).rejects.toThrow('refused');
		expect(pending.busy).toBe(false);
		let ran = false;
		await pending.run('b', async () => {
			ran = true;
		});
		expect(ran).toBe(true);
	});
});
