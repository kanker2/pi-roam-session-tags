// What the page and the server share. Tags belong to the session: no name here carries a person.

import {
	arr,
	bool,
	listOf,
	method,
	obj,
	oneOf,
	Server,
	SessionId,
	type Static,
	str,
} from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { tagsPlugin } from "./plugin.ts";

/** Every tag, in the order the page shows them. */
export const TAGS = ["red", "orange", "yellow", "green", "blue", "purple", "gray"] as const;
export const Tag = oneOf(...TAGS);
export type Tag = Static<typeof Tag>;

export const NAME_MAX = 40;
export const TagName = obj({ tag: Tag, name: str({ max: NAME_MAX }) });
export const TaggedSession = obj({ session: SessionId });
export type TaggedSession = Static<typeof TaggedSession>;

/** One session's tags: read by whoever is present in it, changed by whoever may rename it (Editor). */
export const SessionTags = tagsPlugin.remote("session", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { tags: arr(Tag) },
	methods: { setTag: method(obj({ tag: Tag, on: bool() })) },
	ticks: { edit: { gives: ["setTag"] } },
});

/**
 * What every signed-in person reads: the names given to the tags, and which sessions have any. The ids carry neither
 * the session's name nor its tags: those come from `SessionTags` and the Selection, which check access.
 */
export const TagIndex = tagsPlugin.remote("index", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: { names: listOf(TagName), sessions: listOf(TaggedSession) },
	/** Owners only. An empty name goes back to the colour's own. */
	methods: { rename: method(TagName) },
	ticks: { manage: { gives: ["rename"] } },
});

/** Every session below the sidebar's root that the reader may open, the newest activity first. */
export const AllSessions = tagsPlugin.selection("all-sessions", {
	kinds: [SessionWorkspace],
	depth: "below",
	sort: [{ by: "touchedAt", dir: "desc" }],
});
