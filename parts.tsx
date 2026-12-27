// What the sheet and the sidebar's groups share: a tag's dot and its name.

import { type Hold, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useMemo } from "react";
import { type Tag, TagIndex } from "./contract.ts";
import { messages } from "./messages.ts";
import styles from "./tags.module.css";

export function TagDot({ tag }: { readonly tag: Tag }) {
	return <span aria-hidden="true" className={styles.dot} data-tag={tag} />;
}

/** The menu item's icon, drawn here: Pi Roam's own icons have no tag, and an install has no other icon package. */
export function TagIcon() {
	return (
		<svg
			aria-hidden="true"
			fill="none"
			height="20"
			stroke="currentColor"
			strokeLinejoin="round"
			strokeWidth="1.5"
			viewBox="0 0 20 20"
			width="20"
		>
			<path d="M3 3.75A.75.75 0 0 1 3.75 3H9.5l7.3 7.3a.9.9 0 0 1 0 1.27l-5.23 5.23a.9.9 0 0 1-1.27 0L3 9.5Z" />
			<circle cx="6.5" cy="6.5" fill="currentColor" r="1.1" stroke="none" />
		</svg>
	);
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
