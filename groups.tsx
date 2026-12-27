// The sidebar's groups: one per tag in use, each tagged session the reader may open as an ordinary row (its link, its
// status, its menu). Nothing shows while there are none.

import { SideNavigation } from "@earendil-works/elanor-react";
import { bool, type SelectionRow, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ErrorLine,
	KeyboardArrowDownIcon,
	plugin,
	useAction,
	useHeld,
	useHeldEach,
	usePageSlot,
	useSelection,
} from "@earendil-works/pi-roam/v1/web";
import { type RailModel, type RailRow, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { memo, useEffect, useId, useMemo } from "react";
import { AllSessions, SessionTags, type Tag, type TaggedSession, TagIndex, TAGS } from "./contract.ts";
import { TagDot, useTagName, useTagNames } from "./parts.tsx";
import { tagsPlugin } from "./plugin.ts";
import styles from "./tags.module.css";

type SessionRow = SelectionRow<WorkspaceId>;
/** Whether each tag's group is folded, as it is until opened: each person's own choice, kept on their device. */
const Folded = plugin("session.tags").pageSlot<boolean>("folded", {
	initial: true,
	stored: { version: 1, schema: bool() },
});

const SESSIONS_READ = ["sessions"] as const;

type GroupsProps = { readonly root: WorkspaceId; readonly model: RailModel };

export function TagGroups({ root, model }: GroupsProps) {
	const index = useHeld(TagIndex, {}, SESSIONS_READ);
	const sessions = index.kind === "ready" ? index.held.data.sessions.rows : undefined;
	// Mounted only with tags about: a Pi without any lists no sessions here.
	if (sessions === undefined || sessions.length === 0) return null;
	return <Groups model={model} root={root} sessions={sessions} />;
}

const TAGS_READ = ["tags"] as const;
/** The list is the sidebar's, not the history entry's: a step in the app opens no new one. */
const SCREEN = tagsPlugin.id("sidebar");

function Groups({
	root,
	model,
	sessions,
}: GroupsProps & { readonly sessions: readonly TaggedSession[] }) {
	const nameOf = useTagName(useTagNames());
	// Each answered for this reader: a session they can't open is refused here and stays out.
	const holds = useHeldEach(SessionTags, sessions, TAGS_READ);
	const tagsOf = useMemo(() => {
		const found = new Map<WorkspaceId, readonly Tag[]>();
		holds.forEach((hold, at) => {
			if (hold.kind === "ready") found.set(sessions[at]!.session, hold.held.data.tags);
		});
		return found;
	}, [holds, sessions]);
	const list = useSelection(AllSessions, { workspace: root, screen: SCREEN });
	const rows = list.kind === "ready" ? list.rows : undefined;
	const tagged = useMemo(() => rows?.filter((row) => tagsOf.has(row.row)) ?? [], [rows, tagsOf]);
	// The list comes in pages, the newest activity first: read on until every tagged session is in.
	const more = list.kind === "ready" && list.moreAfter && tagged.length < tagsOf.size ? list.more : undefined;
	const { overlap, error } = useAction();
	const loaded = rows?.length;
	useEffect(() => {
		if (more !== undefined && loaded !== undefined) void overlap(more);
	}, [more, loaded, overlap]);
	const groups = TAGS.map((tag) => ({ tag, own: tagged.filter((row) => tagsOf.get(row.row)!.includes(tag)) })).filter(
		({ own }) => own.length > 0,
	);
	const failure = list.kind === "failed" ? list.error : error;
	return (
		<>
			{groups.length === 0 ? null : (
				<div className={styles.groups} data-tag-groups="">
					{groups.map(({ tag, own }) => (
						<Group key={tag} model={model} name={nameOf(tag)} rows={own} tag={tag} />
					))}
				</div>
			)}
			<ErrorLine text={failure} />
		</>
	);
}

function Group({
	tag,
	name,
	rows,
	model,
}: {
	readonly tag: Tag;
	readonly name: string;
	readonly rows: readonly SessionRow[];
	readonly model: RailModel;
}) {
	const label = useId();
	const [folded, setFolded] = usePageSlot(Folded, tag);
	return (
		<SideNavigation.Root aria-labelledby={label} data-tag-group={tag}>
			<SideNavigation.Group aria-labelledby={label} className={styles.group} role="group">
				<SideNavigation.GroupLabel className={styles.label} id={label}>
					<button
						aria-expanded={!folded}
						className={styles.fold}
						data-tag-fold={tag}
						onClick={() => setFolded(!folded)}
						type="button"
					>
						<TagDot tag={tag} />
						<span className={styles.name}>{name}</span>
						{folded ? <span className={styles.count}>{rows.length}</span> : null}
						<span aria-hidden="true" className={styles.chevron}>
							<KeyboardArrowDownIcon />
						</span>
					</button>
				</SideNavigation.GroupLabel>
				{folded ? null : (
					<SideNavigation.List>
						{rows.map((row) => (
							<SessionItem key={row.row} model={model} row={row} />
						))}
					</SideNavigation.List>
				)}
			</SideNavigation.Group>
		</SideNavigation.Root>
	);
}

/** Drawn again only when its own row changes. */
const SessionItem = memo(function SessionItem({ row, model }: { readonly row: SessionRow; readonly model: RailModel }) {
	const railRow = useMemo(
		(): RailRow => ({
			kind: "workspace",
			workspace: row.row,
			workspaceKind: row.kind,
			name: row.name,
			// All a listed session says of where it is: its parent.
			path: [row.parent, row.row],
			presence: {
				kind: "present",
				touchedAt: row.touchedAt,
				attention: row.attention,
				summary: row.summary,
				marks: row.marks,
			},
			access: undefined,
		}),
		[row],
	);
	return (
		<SideNavigation.Item>
			<RailRowView model={model} row={railRow} />
		</SideNavigation.Item>
	);
});
