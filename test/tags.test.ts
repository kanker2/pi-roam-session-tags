// Tags belong to the session: two people see and change the same ones, access decides who, and an old tagged session
// is still found when the sidebar's list has more pages.

import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as ctx, type SessionId, until, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	BROWSER_SKIP,
	Browser,
	DESKTOP,
	openPage,
	owner,
	type PagePerson,
	person,
	refused,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	ids,
	type TestServer,
	testServer,
} from "@earendil-works/pi-roam/v1/testing";
import { SessionTags, TagIndex } from "../contract.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
/** The plugin as an install has it: no node_modules. */
let copy: string;
before(async () => {
	copy = await mkdtemp(join(tmpdir(), "session-tags-"));
	await cp(ROOT, copy, { recursive: true, filter: (path) => !["node_modules", ".git"].includes(basename(path)) });
});
after(() => rm(copy, { recursive: true, force: true }));

async function sessionMaker(server: TestServer, by: PagePerson) {
	const pi = await server.host.root(async (c) => (await c.get(Things, {})).pi({}, c), ctx);
	const provider = await testModelProvider(server, { workspace: pi, by, script: [] }, ctx);
	const input = { model: { provider, model: ids.model("faux-1"), thinking: "off" } } as const;
	const make = async (name: string, workspace: WorkspaceId = pi) => {
		const made = await server.host.root(
			async (c) =>
				makeWorkspace(
					await c.get(Things, {}),
					SessionWorkspace,
					{ workspace, name, input, by: { kind: "person", person: by.person } },
					c,
				),
			ctx,
		);
		return made.workspace as WorkspaceId & SessionId;
	};
	return { pi, make };
}

describe("on the server", () => {
	let server: TestServer;
	before(async () => {
		server = await testServer({ plugins: [copy, TEST_MODEL_PROVIDER] }, ctx);
	});
	after(() => server?.close(ctx));

	it("shares a session's tags and refuses who may not", async () => {
		const first = await owner(server, ctx);
		const { make } = await sessionMaker(server, first);
		const session = await make("Shared");
		const editor = await person(server, { name: "Editor", in: [session] }, ctx);
		const reader = await person(server, { name: "Reader", in: [session], role: "viewer" }, ctx);
		const outsider = await person(server, { name: "Outsider" }, ctx);
		const at = async (who: PagePerson) => (await server.client(who, ctx)).get(SessionTags, { session }, ctx);

		const [mine, theirs, read] = await Promise.all([at(first), at(editor), at(reader)]);
		await mine.setTag!({ tag: "yellow", on: true }, ctx);
		await until(theirs.tags, (tags) => tags.includes("yellow"), ctx);
		await theirs.setTag!({ tag: "red", on: true }, ctx);
		await until(mine.tags, (tags) => tags.join() === "red,yellow", ctx);
		await theirs.setTag!({ tag: "yellow", on: false }, ctx);
		await until(read.tags, (tags) => tags.join() === "red", ctx);

		assert.equal(read.granted.has("edit"), false);
		await refused(at(outsider), "forbidden");
	});

	it("shares the names, which only an owner sets", async () => {
		const first = await owner(server, ctx);
		const other = await person(server, { name: "Other" }, ctx);
		const mine = await (await server.client(first, ctx)).get(TagIndex, {}, ctx);
		const theirs = await (await server.client(other, ctx)).get(TagIndex, {}, ctx);
		assert.equal(theirs.granted.has("manage"), false);
		await mine.rename!({ tag: "yellow", name: " Waiting " }, ctx);
		await until(theirs.names, ({ rows }) => rows.some((row) => row.name === "Waiting"), ctx);
		await mine.rename!({ tag: "yellow", name: "" }, ctx);
		await until(theirs.names, ({ rows }) => rows.length === 0, ctx);
	});
});

it("tags from the row's menu and groups for both people", { skip: BROWSER_SKIP, timeout: 240_000 }, async (t) => {
	const page = await openPage({ plugins: [copy, TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP }, ctx);
	const { server, browser: b } = page;
	t.after(async () => {
		await page.close(ctx);
		assert.deepEqual(b.errors, []);
		assert.deepEqual(server.errors, []);
	});
	const { pi, make } = await sessionMaker(server, page.as);
	const old = await make("The oldest one");
	// More than a page of newer sessions, so the tagged one is not in the first.
	for (let n = 0; n < 120; n++) await make(`Newer ${n}`);
	const other = await person(server, { name: "Second", in: [pi] }, ctx);
	const theirs = await (await server.client(other, ctx)).get(SessionTags, { session: old }, ctx);

	await page.open(`/w/${pi}/${old}`);
	await theirs.setTag!({ tag: "yellow", on: true }, ctx);
	const row = `[data-tag-group="yellow"] [data-coding-row="${old}"]`;
	await b.wait(`document.querySelector('${row}')`);

	// A folded group keeps its label, also after a reload.
	await b.evaluate(`document.querySelector('[data-tag-fold="yellow"]').click()`);
	await b.wait(`!document.querySelector('${row}') && document.querySelector('[data-tag-fold="yellow"]').ariaExpanded === 'false'`);
	if (process.env.TAGS_SHOTS) await b.screenshot(join(process.env.TAGS_SHOTS, "folded.png"));
	await b.reload();
	await b.wait(`document.querySelector('[data-tag-fold="yellow"]')?.ariaExpanded === 'false'`);
	assert.equal(await b.evaluate(`document.querySelector('${row}') === null`), true);
	await b.evaluate(`document.querySelector('[data-tag-fold="yellow"]').click()`);
	await b.wait(`document.querySelector('${row}')`);

	// The menu's item opens the sheet; a switch there reaches the other person.
	await b.evaluate(
		`document.querySelector('${row}').dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: 60, clientY: 200, button: 2}))`,
	);
	const item = `[...document.querySelectorAll('[role=menuitem]')].find((el) => el.textContent.includes('Tags…'))`;
	await b.wait(item);
	assert.ok(await b.evaluate(`(${item}).querySelector('svg') !== null`), "the item has its icon");
	if (process.env.TAGS_SHOTS) await b.screenshot(join(process.env.TAGS_SHOTS, "menu.png"));
	await b.evaluate(`(${item}).click()`);
	await b.wait(`document.querySelector('[data-tag-switch="blue"]')`);
	await b.settled("[data-tags-sheet]");
	if (process.env.TAGS_SHOTS) await b.screenshot(join(process.env.TAGS_SHOTS, "sheet.png"));
	await b.evaluate(`document.querySelector('[data-tag-switch="blue"]').click()`);
	await until(theirs.tags, (tags) => tags.join() === "yellow,blue", ctx);
	await b.wait(`document.querySelector('[data-tag-group="blue"] [data-coding-row="${old}"]')`);
	await b.evaluate(`document.querySelector('[data-tag-switch="yellow"]').click()`);
	await b.wait(`!document.querySelector('[data-tag-group="yellow"]')`);

	// An owner's name for a tag names its group.
	await b.evaluate(`document.querySelector('[data-tags-edit-names]').click()`);
	await b.wait(`document.querySelector('input[data-tag-name="blue"]')`);
	await b.type('input[data-tag-name="blue"]', "Waiting");
	if (process.env.TAGS_SHOTS) await b.screenshot(join(process.env.TAGS_SHOTS, "names.png"));
	await b.evaluate(`document.querySelector('[data-tags-save]').click()`);
	await b.wait(`document.querySelector('[data-tag-group="blue"]').innerText.includes('Waiting')`);
	await b.escape();
	await b.wait(`!document.querySelector('[data-tags-sheet]')`);
	if (process.env.TAGS_SHOTS) await b.screenshot(join(process.env.TAGS_SHOTS, "rail.png"));

	await theirs.setTag!({ tag: "blue", on: false }, ctx);
	await b.wait(`!document.querySelector('[data-tag-group]')`);
});
