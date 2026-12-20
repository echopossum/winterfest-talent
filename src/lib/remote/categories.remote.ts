import * as v from 'valibot';
import { form, query } from '$app/server';
import { runAsActor, runFormAsActor } from '#lib/server/adapter.ts';
import * as show from '#lib/server/show/index.ts';
import { limits, tooLong } from '#lib/server/show/index.ts';

/** Every Category in position order, with the Categories Locked flag. */
export const getCategories = query(() => runAsActor(show.listCategories));

const id = v.pipe(v.number(), v.integer());

// Mirrors the domain rules so issues show next to the fields; the domain module still enforces them.
const details = {
	name: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty('Enter a name for the Category.'),
		v.maxLength(limits.categoryName, tooLong('The name', limits.categoryName))
	),
	maximum: v.pipe(
		v.number('Enter a maximum score.'),
		v.integer('The maximum must be a whole number.'),
		v.minValue(1, 'The maximum must be at least 1.')
	),
	bonus: v.optional(v.boolean(), false)
};

export const createCategory = form(v.object(details), async (input) => {
	await runFormAsActor((actor, db) => show.createCategory(actor, db, input));
	await getCategories().refresh();
});

export const updateCategory = form(v.object({ id, ...details }), async (input) => {
	await runFormAsActor((actor, db) => show.updateCategory(actor, db, input));
	await getCategories().refresh();
});

export const moveCategory = form(
	v.object({ id, direction: v.picklist(['up', 'down']) }),
	async (input) => {
		await runFormAsActor((actor, db) => show.moveCategory(actor, db, input));
		await getCategories().refresh();
	}
);

export const deleteCategory = form(v.object({ id }), async (input) => {
	await runFormAsActor((actor, db) => show.deleteCategory(actor, db, input));
	await getCategories().refresh();
});
