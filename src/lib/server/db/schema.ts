import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	pgEnum,
	pgSequence,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';
import { actStatuses, unitTypes } from '../../act-display.ts';

export const roleEnum = pgEnum('role', ['staff', 'judge', 'admin']);

// Better Auth tables. Column keys must match Better Auth's field names.

export const user = pgTable('user', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: boolean('email_verified').default(false).notNull(),
	image: text('image'),
	// Null means the account has no role. Never settable by the client (see createAuth).
	role: roleEnum('role'),
	createdAt: timestamp('created_at').defaultNow().notNull(),
	updatedAt: timestamp('updated_at')
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull()
});

export const session = pgTable(
	'session',
	{
		id: text('id').primaryKey(),
		expiresAt: timestamp('expires_at').notNull(),
		token: text('token').notNull().unique(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at')
			.$onUpdate(() => new Date())
			.notNull(),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(table) => [index('session_user_id_idx').on(table.userId)]
);

export const account = pgTable(
	'account',
	{
		id: text('id').primaryKey(),
		accountId: text('account_id').notNull(),
		providerId: text('provider_id').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: timestamp('access_token_expires_at'),
		refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
		scope: text('scope'),
		password: text('password'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at')
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [index('account_user_id_idx').on(table.userId)]
);

export const verification = pgTable(
	'verification',
	{
		id: text('id').primaryKey(),
		identifier: text('identifier').notNull(),
		value: text('value').notNull(),
		expiresAt: timestamp('expires_at').notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at')
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [index('verification_identifier_idx').on(table.identifier)]
);

// Show tables.

/** The show's single settings row. A missing row reads as the defaults (Registration Open off). */
export const settings = pgTable(
	'settings',
	{
		id: integer('id').primaryKey().default(1),
		registrationOpen: boolean('registration_open').default(false).notNull()
	},
	(table) => [check('settings_single_row', sql`${table.id} = 1`)]
);

export const unitTypeEnum = pgEnum('unit_type', unitTypes);
export const actStatusEnum = pgEnum('act_status', actStatuses);

/** Stage Numbers: sequential from 1, never reused. Gaps (e.g. from a rejected insert) are fine. */
export const stageNumberSequence = pgSequence('stage_number_seq', { startWith: 1 });

export const acts = pgTable(
	'acts',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		// Null once the owning account is deleted; the Act is kept so its Stage Number stays reserved.
		ownerId: text('owner_id').references(() => user.id, { onDelete: 'set null' }),
		stageNumber: integer('stage_number')
			.notNull()
			.unique()
			.default(sql`nextval('stage_number_seq')`),
		firstName: text('first_name').notNull(),
		lastName: text('last_name').notNull(),
		email: text('email').notNull(),
		// 10 digits, no punctuation.
		phone: text('phone').notNull(),
		unitType: unitTypeEnum('unit_type').notNull(),
		unitNumber: text('unit_number'),
		council: text('council').notNull(),
		description: text('description'),
		// An optional web address for the Act's media; the app never fetches or stores the media.
		mediaLink: text('media_link'),
		mediaLinkChangedAt: timestamp('media_link_changed_at', { withTimezone: true }),
		status: actStatusEnum('status').default('registered').notNull(),
		checkedInAt: timestamp('checked_in_at'),
		queuedAt: timestamp('queued_at'),
		performedAt: timestamp('performed_at'),
		withdrawnAt: timestamp('withdrawn_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at')
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		// At most one non-Withdrawn Act per account. The predicate must match `notWithdrawn` in
		// show/act-queries.ts, the one definition every query uses.
		uniqueIndex('acts_one_active_per_owner')
			.on(table.ownerId)
			.where(sql`${table.status} <> 'withdrawn'`)
	]
);

export const performers = pgTable(
	'performers',
	{
		actId: uuid('act_id')
			.notNull()
			.references(() => acts.id, { onDelete: 'cascade' }),
		position: integer('position').notNull(),
		firstName: text('first_name').notNull(),
		lastName: text('last_name').notNull()
	},
	(table) => [primaryKey({ columns: [table.actId, table.position] })]
);

/** A criterion Acts are judged on. Listed by `position`; a Bonus Category may be left unscored. */
export const category = pgTable('category', {
	id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
	name: text('name').notNull(),
	maximum: integer('maximum').notNull(),
	bonus: boolean('bonus').default(false).notNull(),
	position: integer('position').notNull()
});

/** One Judge's scores for one Act. A Judge has at most one per Act. */
export const scorecards = pgTable(
	'scorecards',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		actId: uuid('act_id')
			.notNull()
			.references(() => acts.id, { onDelete: 'cascade' }),
		// The Judge the Scorecard belongs to.
		judgeId: text('judge_id')
			.notNull()
			.references(() => user.id, { onDelete: 'restrict' }),
		// Who typed it in: the Judge, or an Admin Scoring on Behalf.
		enteredById: text('entered_by_id')
			.notNull()
			.references(() => user.id, { onDelete: 'restrict' }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		lastEditedById: text('last_edited_by_id').references(() => user.id, { onDelete: 'set null' }),
		lastEditedAt: timestamp('last_edited_at')
	},
	(table) => [uniqueIndex('scorecards_one_per_judge_per_act').on(table.actId, table.judgeId)]
);

export const scorecardScores = pgTable(
	'scorecard_scores',
	{
		scorecardId: uuid('scorecard_id')
			.notNull()
			.references(() => scorecards.id, { onDelete: 'cascade' }),
		categoryId: integer('category_id')
			.notNull()
			.references(() => category.id, { onDelete: 'restrict' }),
		score: integer('score').notNull()
	},
	(table) => [primaryKey({ columns: [table.scorecardId, table.categoryId] })]
);

/** An Act's optional Audio Track: the file lives in audio storage, this row says which one. */
export const audioTracks = pgTable('audio_tracks', {
	id: uuid('id').primaryKey().defaultRandom(),
	actId: uuid('act_id')
		.notNull()
		.unique()
		.references(() => acts.id, { onDelete: 'cascade' }),
	storageKey: text('storage_key').notNull(),
	originalFilename: text('original_filename').notNull(),
	contentType: text('content_type').notNull(),
	size: integer('size').notNull(),
	uploadedAt: timestamp('uploaded_at').defaultNow().notNull()
});
