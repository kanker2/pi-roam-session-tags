// The store (one row per tagged session, one per named tag) and the two objects the page holds.

import {
	type Admission,
	type Admit,
	allow,
	arr,
	bool,
	constant,
	defineFacet,
	deny,
	eq,
	json,
	method,
	obj,
	type PiRoamPrincipal,
	queries,
	query,
	SessionId,
	str,
} from "@earendil-works/pi-roam/v1";
import {
	admitOwner,
	callerOfPrincipal,
	givesTo,
	serveSelections,
	WorkspaceKindOf,
} from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AllSessions, SessionTags, Tag, TaggedSession, TagIndex, TagName, TAGS } from "./contract.ts";
import { messages } from "./messages.ts";
import { tagsPlugin } from "./plugin.ts";

/** Checks no caller: the remote objects' admissions do. */
const TagStore = tagsPlugin.local("store", {
	version: 1,
	params: {},
	members: {
		tagged: queries(obj({ session: SessionId, tags: arr(Tag) }), { ofSession: obj({ session: SessionId }) }),
		sessions: queries(TaggedSession, { all: obj({}) }),
		names: queries(TagName, { all: obj({}) }),
		setTag: method(obj({ session: SessionId, tag: Tag, on: bool() })),
		rename: method(TagName),
	},
});

const Tagged = tagsPlugin.table("tagged", {
	version: 1,
	columns: { session: SessionId, tags: json(arr(Tag), { version: 1 }) },
	key: ["session"],
});

const Names = tagsPlugin.table("names", {
	version: 1,
	columns: { tag: str<Tag>(), name: str() },
	key: ["tag"],
});

const READ = allow({});
const EDIT = allow({ granted: ["edit"] });
const MANAGE = allow({ granted: ["manage"] });
const NOT_HERE: Admission<never> = deny("tags: not present in this session", messages.message("notPresent"));
const NOT_A_PERSON: Admission<never> = deny("tags: only a person reads the tags' index");

/** Whoever is present in the session, live; Rename there (an Editor's) also gives the change. */
const admitAtSession: Admit<typeof SessionTags, PiRoamPrincipal> = ({ session }, principal, self) => {
	const kind = self.get(WorkspaceKindOf, { workspace: session }).kind;
	return self.derive([kind, givesTo(self, session, callerOfPrincipal(principal))], ([of, answers]) => {
		// `session` is the caller's text, so a property the answers inherit is no answer.
		if (of !== SessionWorkspace.name || !Object.hasOwn(answers, session)) return NOT_HERE;
		return answers[session]!.ticks.includes("rename") ? EDIT : READ;
	});
};

/** Any person; an owner also names the tags. */
const admitToIndex: Admit<typeof TagIndex, PiRoamPrincipal> = (_params, principal, self) =>
	principal.kind === "person"
		? self.derive([admitOwner({}, principal, self)], ([owner]) => (owner.kind === "allow" ? MANAGE : READ))
		: constant(NOT_A_PERSON);

export default defineFacet((host) => {
	serveSelections(host, [AllSessions]);

	host.serve(TagStore, (_params, self) => {
		const tagged = self.table(Tagged);
		const names = self.table(Names);
		const rows = self.queries(
			tagged,
			{ map: ({ session, tags }) => ({ session, tags }) },
			{ ofSession: ({ session }: { session: SessionId }) => query(Tagged).where((row) => eq(row.session, session)) },
		);
		const sessions = self.queries(
			tagged,
			// A change of a session's tags is no change here.
			{ map: ({ session }) => ({ session }), reads: ["session"] },
			{ all: (_args: Record<never, never>) => query(Tagged) },
		);
		const given = self.queries(
			names,
			{ map: ({ tag, name }) => ({ tag, name }) },
			{ all: (_args: Record<never, never>) => query(Names) },
		);
		return {
			tagged: rows,
			sessions,
			names: given,
			setTag: ({ session, tag, on }, ctx) =>
				self.tx(async (tx) => {
					const had = (await tx.get(tagged, { session }))?.tags ?? [];
					const tags = TAGS.filter((each) => (each === tag ? on : had.includes(each)));
					if (tags.length === 0) tx.delete(tagged, { session });
					else tx.put(tagged, { session, tags });
					return null;
				}, ctx),
			rename: ({ tag, name }, ctx) =>
				self.tx(async (tx) => {
					const text = name.trim();
					if (text === "") tx.delete(names, { tag });
					else tx.put(names, { tag, name: text });
					return null;
				}, ctx),
		};
	});

	host.serve(
		SessionTags,
		({ session }, _principal, _admitted, self) => {
			const store = self.get(TagStore, {});
			const found = self.liveQuery(store.tagged.ofSession, { session }, { first: 1 });
			return {
				tags: self.derive([found], ([{ rows }]) => rows[0]?.tags ?? []),
				setTag: ({ tag, on }, ctx) => store.setTag({ session, tag, on }, ctx),
			};
		},
		{ admit: admitAtSession },
	);

	host.serve(
		TagIndex,
		(_params, _principal, _admitted, self) => {
			const store = self.get(TagStore, {});
			return {
				names: self.list("names", [[store.names.all, {}]]).value,
				sessions: self.list("sessions", [[store.sessions.all, {}]]).value,
				rename: (args, ctx) => store.rename(args, ctx),
			};
		},
		{ admit: admitToIndex },
	);
});
