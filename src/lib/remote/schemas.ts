import * as v from 'valibot';

// Input shapes shared by the remote functions. The domain module enforces the real rules (score
// ranges, required Categories); these only check the shape.

export const uuid = v.pipe(v.string(), v.uuid());

/** `{ actId }`, for the one-click Act commands. */
export const actIdInput = v.object({ actId: uuid });

/** One Category's score on a Scorecard; blank (null) is only allowed for a Bonus Category. */
export const scoresInput = v.array(
	v.object({
		categoryId: v.pipe(v.number(), v.integer()),
		score: v.nullable(v.number())
	})
);
