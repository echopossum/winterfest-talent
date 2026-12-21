// One in-flight action per page. While it runs, `busy` is true so every action button on the page
// can disable itself, and `is(key)` marks the pressed one. A second call while busy is dropped
// (a double tap lands before the buttons re-render); the server's refusals stay the safety net
// between two phones.
export function createPending() {
	let current = $state<string | null>(null);
	let locked = false;

	return {
		get busy() {
			return current !== null;
		},
		is(key: string) {
			return current === key;
		},
		/** Runs `action` unless another one is in flight. Settles (success or failure) before unlocking. */
		async run(key: string, action: () => Promise<void>): Promise<void> {
			if (locked) return;
			locked = true;
			current = key;
			try {
				await action();
			} finally {
				locked = false;
				current = null;
			}
		}
	};
}
