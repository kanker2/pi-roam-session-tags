// The sheet "Tags…" opens: a switch per tag for the session, and the tags' names for an owner.

import { Button, Text } from "@earendil-works/elanor-react";
import type { ModalRouteId, SessionId } from "@earendil-works/pi-roam/v1";
import {
	ErrorLine,
	InputRow,
	NotAvailable,
	plugin,
	type RouteShape,
	RowList,
	SheetFrame,
	SwitchRow,
	useAction,
	useHeld,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import type { ModalRouteProps } from "@earendil-works/pi-roam/v1/web/kit";
import { useState } from "react";
import { NAME_MAX, SessionTags, type Tag, TAGS } from "./contract.ts";
import { messages } from "./messages.ts";
import { TAG_ICONS, useTagNames, useTagName } from "./parts.tsx";
import styles from "./tags.module.css";

export const TagsModal: ModalRouteId = plugin("session.tags").modalRoute("tags");

/** The session the sheet is about, as the address carries it; the server decides whether the reader may see it. */
export const sheetRoute: RouteShape<SessionId> = {
	parse: ([session, ...inner]) => (session === undefined ? undefined : { value: session as SessionId, inner }),
	format: (session) => [session],
};

export function TagsSheet({ route, close }: ModalRouteProps<SessionId>) {
	const { t } = useMessages(messages);
	const [naming, setNaming] = useState(false);
	return (
		<SheetFrame onClose={close} title={t("title")}>
			<div className={styles.sheet} data-tags-sheet="">
				{naming ? <TagNames done={() => setNaming(false)} /> : <TagSwitches name={() => setNaming(true)} session={route.value} />}
			</div>
		</SheetFrame>
	);
}

const TAGS_READ = ["tags"] as const;

function TagSwitches({ session, name }: { readonly session: SessionId; readonly name: () => void }) {
	const { t } = useMessages(messages);
	const hold = useHeld(SessionTags, { session }, TAGS_READ);
	const index = useTagNames();
	const nameOf = useTagName(index);
	const action = useAction();
	if (hold.kind === "loading") return null;
	if (hold.kind === "failed") return <ErrorLine text={hold.error} />;
	if (hold.kind === "unavailable") return hold.why === undefined ? <NotAvailable /> : <Text>{hold.why}</Text>;
	const edit = hold.held.can.edit;
	return (
		<>
			<Text>{t(edit === undefined ? "readOnly" : "shared")}</Text>
			<RowList>
				{TAGS.map((tag) => (
					<SwitchRow
						checked={hold.held.data.tags.includes(tag)}
						data={{ "data-tag-switch": tag }}
						Icon={TAG_ICONS[tag]}
						key={tag}
						label={nameOf(tag)}
						onChange={
							edit === undefined ? undefined : (on) => void action.overlap((ctx) => edit.setTag({ tag, on }, ctx))
						}
					/>
				))}
			</RowList>
			<ErrorLine text={action.error} />
			{index.kind === "ready" && index.held.can.manage !== undefined ? (
				<div className={styles.actions}>
					<Button data-tags-edit-names="" hierarchy="tertiary" onClick={name}>
						{t("editNames")}
					</Button>
				</div>
			) : null}
		</>
	);
}

function TagNames({ done }: { readonly done: () => void }) {
	const { t } = useMessages(messages);
	const index = useTagNames();
	const action = useAction();
	const [typed, setTyped] = useState<Partial<Record<Tag, string>>>({});
	if (index.kind !== "ready" || index.held.can.manage === undefined) return <NotAvailable />;
	const { rename } = index.held.can.manage;
	const saved = (tag: Tag) => index.held.data.names.rows.find((row) => row.tag === tag)?.name ?? "";
	const save = async () => {
		const result = await action.run(async (ctx) => {
			// Only what was typed: a name another owner changed meanwhile stays.
			for (const tag of TAGS) {
				const name = typed[tag];
				if (name !== undefined && name !== saved(tag)) await rename({ tag, name }, ctx);
			}
		});
		if (result.kind === "done") done();
	};
	return (
		<>
			<Text>{t("namesShared")}</Text>
			<RowList>
				{TAGS.map((tag) => (
					<InputRow
						data={{ "data-tag-name": tag }}
						key={tag}
						label={t(tag)}
						onChange={(name) => setTyped((before) => ({ ...before, [tag]: name.slice(0, NAME_MAX) }))}
						onSubmit={() => void save()}
						placeholder={t(tag)}
						value={typed[tag] ?? saved(tag)}
					/>
				))}
			</RowList>
			<ErrorLine text={action.error} />
			<div className={styles.actions}>
				<Button hierarchy="tertiary" onClick={done}>
					{t("cancel")}
				</Button>
				<Button data-tags-save="" disabled={action.pending} onClick={() => void save()}>
					{t("save")}
				</Button>
			</div>
		</>
	);
}
