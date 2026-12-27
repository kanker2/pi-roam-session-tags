import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { CodingRailActions, CodingRailSections, type RailAction } from "@earendil-works/pi-roam/v1/web/coding";
import { modalRouteView, openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { TagGroups } from "./groups.tsx";
import { messages } from "./messages.ts";
import { TagIcon } from "./parts.tsx";
import { tagsPlugin } from "./plugin.ts";
import { sheetRoute, TagsModal, TagsSheet } from "./sheet.tsx";

const OPEN_TAGS: RailAction = {
	id: tagsPlugin.id("open"),
	title: messages.message("open"),
	order: 70,
	icon: TagIcon,
	appliesTo: (row) => row.kind === "workspace" && row.workspaceKind === SessionWorkspace.name,
	run: async (row) => openModalRoute(TagsModal, [row.workspace]),
};

export default defineFacet((_host, self) => {
	self.contribute(CodingRailActions, [OPEN_TAGS]);
	// Between Pinned (10) and the tree (50). No title: it would stay while there are no groups.
	self.contribute(CodingRailSections, [
		{ slot: "body", part: tagsPlugin.id("groups"), order: 20, component: TagGroups },
	]);
	modalRouteView(self, { id: TagsModal, component: TagsSheet, route: sheetRoute });
	self.contribute(Translations, messages.translations);
});
