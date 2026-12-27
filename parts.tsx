// What the sheet and the sidebar's groups share: a tag's dot and its name.

import { type Hold, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useMemo } from "react";
import { type Tag, TagIndex } from "./contract.ts";
import { messages } from "./messages.ts";
import styles from "./tags.module.css";

export function TagDot({ tag }: { readonly tag: Tag }) {
	return <span aria-hidden="true" className={styles.dot} data-tag={tag} />;
}

/** One icon component per tag, so a row keeps the same one between renders. */
export const TAG_ICONS: Record<Tag, () => React.JSX.Element> = {
	red: () => <TagDot tag="red" />,
	orange: () => <TagDot tag="orange" />,
	yellow: () => <TagDot tag="yellow" />,
	green: () => <TagDot tag="green" />,
	blue: () => <TagDot tag="blue" />,
	purple: () => <TagDot tag="purple" />,
	gray: () => <TagDot tag="gray" />,
};

const READ = ["names"] as const;
type NamesHold = Hold<typeof TagIndex, typeof READ>;

export function useTagNames(): NamesHold {
	return useHeld(TagIndex, {}, READ);
}

/** The name given to each tag, else its colour's. */
export function useTagName(index: NamesHold): (tag: Tag) => string {
	const { t } = useMessages(messages);
	const names = index.kind === "ready" ? index.held.data.names.rows : undefined;
	return useMemo(() => {
		const given = new Map(names?.map((row) => [row.tag, row.name]));
		return (tag) => given.get(tag) ?? t(tag);
	}, [names, t]);
}
