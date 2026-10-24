import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createAudioStorage } from '#lib/server/audio/audio-storage.ts';
import {
	checkIn,
	createAccount,
	createCategory,
	deleteAccount,
	deleteCategory,
	deleteScorecard,
	downloadAllAudio,
	downloadAudioChangedSince,
	downloadAudioTrack,
	editScorecard,
	getActForAdmin,
	getAdminActView,
	getBackstage,
	getResults,
	listAllActs,
	listAudioTracks,
	listCategories,
	listJudgingPanel,
	listMyScorecards,
	listRunningOrder,
	listScorableActs,
	listScorecardsForAct,
	listScoringCategories,
	listUsers,
	markPerformed,
	moveCategory,
	resetPassword,
	restoreAct,
	searchCheckIn,
	sendToBack,
	setRegistrationOpen,
	setUserRole,
	submitScorecard,
	undoCheckIn,
	undoPerformed,
	updateCategory,
	type Actor
} from '#lib/server/show/index.ts';
import { db } from '../../../test/db.ts';
import {
	aJudge,
	aStaffMember,
	aUserWithNoRole,
	anAdmin,
	anAnonymousVisitor
} from '../../../test/factories.ts';

type Command = (actor: Actor) => Promise<unknown>;

const id = () => randomUUID();
const storage = createAudioStorage('/nonexistent-audio-root');

// Each command, grouped by who may run it. Everyone else must be "not permitted", whatever the
// input, before anything is read or written.
const adminOnly: Record<string, Command> = {
	listUsers: (a) => listUsers(a, db),
	setUserRole: (a) => setUserRole(a, db, { userId: 'x', role: 'staff' }),
	createAccount: (a) =>
		createAccount(a, db, { name: 'N', email: 'n@example.test', password: 'password1' }),
	resetPassword: (a) => resetPassword(a, db, { userId: 'x', password: 'password1' }),
	deleteAccount: (a) => deleteAccount(a, db, { userId: 'x' }),
	setRegistrationOpen: (a) => setRegistrationOpen(a, db, true),
	listAllActs: (a) => listAllActs(a, db, { query: '' }),
	getActForAdmin: (a) => getActForAdmin(a, db, id()),
	getAdminActView: (a) => getAdminActView(a, db, id()),
	restoreAct: (a) => restoreAct(a, db, id()),
	listCategories: (a) => listCategories(a, db),
	createCategory: (a) => createCategory(a, db, { name: 'C', maximum: 5, bonus: false }),
	updateCategory: (a) => updateCategory(a, db, { id: 1, name: 'C', maximum: 5, bonus: false }),
	moveCategory: (a) => moveCategory(a, db, { id: 1, direction: 'up' }),
	deleteCategory: (a) => deleteCategory(a, db, { id: 1 }),
	listScorecardsForAct: (a) => listScorecardsForAct(a, db, id()),
	editScorecard: (a) => editScorecard(a, db, { scorecardId: id(), scores: [] }),
	deleteScorecard: (a) => deleteScorecard(a, db, { scorecardId: id() }),
	listJudgingPanel: (a) => listJudgingPanel(a, db),
	getResults: (a) => getResults(a, db)
};

const staffOrAdmin: Record<string, Command> = {
	searchCheckIn: (a) => searchCheckIn(a, db, { query: '' }),
	listRunningOrder: (a) => listRunningOrder(a, db),
	checkIn: (a) => checkIn(a, db, { actId: id() }),
	undoCheckIn: (a) => undoCheckIn(a, db, { actId: id() }),
	getBackstage: (a) => getBackstage(a, db),
	markPerformed: (a) => markPerformed(a, db, { actId: id() }),
	sendToBack: (a) => sendToBack(a, db, { actId: id() }),
	undoPerformed: (a) => undoPerformed(a, db, { actId: id() }),
	listAudioTracks: (a) => listAudioTracks(a, db),
	downloadAudioTrack: (a) => downloadAudioTrack(a, db, storage, id()),
	downloadAllAudio: (a) => downloadAllAudio(a, db, storage),
	downloadAudioChangedSince: (a) => downloadAudioChangedSince(a, db, storage, new Date())
};

const judgeOrAdmin: Record<string, Command> = {
	listScorableActs: (a) => listScorableActs(a, db),
	listScoringCategories: (a) => listScoringCategories(a, db),
	submitScorecard: (a) => submitScorecard(a, db, { actId: id(), scores: [] })
};

const judgeOnly: Record<string, Command> = {
	listMyScorecards: (a) => listMyScorecards(a, db)
};

async function actors() {
	return {
		anonymous: anAnonymousVisitor(),
		none: await aUserWithNoRole(),
		staff: await aStaffMember(),
		judge: await aJudge(),
		admin: await anAdmin()
	};
}

type Who = keyof Awaited<ReturnType<typeof actors>>;

const matrix: [string, Record<string, Command>, Who[]][] = [
	['Admins', adminOnly, ['anonymous', 'none', 'staff', 'judge']],
	['Staff and Admins', staffOrAdmin, ['anonymous', 'none', 'judge']],
	['Judges and Admins', judgeOrAdmin, ['anonymous', 'none', 'staff']],
	['Judges', judgeOnly, ['anonymous', 'none', 'staff', 'admin']]
];

describe('permission boundary of every command', () => {
	for (const [allowed, commands, refused] of matrix) {
		describe(`commands for ${allowed} only`, () => {
			for (const [name, run] of Object.entries(commands)) {
				it(`${name} refuses everyone else as "not permitted"`, async () => {
					const all = await actors();
					for (const who of refused) {
						await expect(run(all[who]), `${name} as ${who}`).rejects.toMatchObject({
							code: 'not_permitted'
						});
					}
				});
			}
		});
	}
});
