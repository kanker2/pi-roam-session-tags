# Session tags

Colour tags on [Pi Roam](https://pi.dev) sessions. A tag belongs to the session, not to the person who set it:
everyone who can open the session sees the same tags, and changes show for all of them at once.

## Use

- Open a session's menu in the Coding sidebar and select **Tags…**. Turn each colour on or off.
- Tagged sessions also show in the sidebar in one group per tag, above the places. A session with two tags is in both
  groups. The groups start folded. Select a group's name to unfold or fold it: each person's choice, kept on their device.
- An owner can give each tag a name: **Tags… → Edit names**. The names are the same for everyone.

## Who can do what

| Action | Who |
|---|---|
| See a session's tags | People who can open the session |
| Change a session's tags | People who can edit the session (the ones who can rename it) |
| Name the tags | Owners |

The page of each signed-in person receives the tag names and the ids of the tagged sessions. An id does not show the
name, the content or the tags of a session that the person can't open.

## Install

It needs Pi Roam 1.10 or later.

```sh
git clone https://github.com/kanker2/pi-roam-session-tags
pi-roam plugin install ./pi-roam-session-tags
```

It adds its own **Tags…** item. Turn off other plugins that add one, such as `vantuh.tags`. Tags set with another
plugin are not imported.

## Develop

```sh
npm install
npm run check
PI_ROAM_BROWSER_TESTS=1 CHROMIUM_BIN=/usr/bin/chromium npm test
```

## Credits

The idea comes from the `tags` plugin of [vantuh/pi-roam-plugins](https://github.com/vantuh/pi-roam-plugins), which
keeps each person's tags apart. This plugin is a separate implementation and contains none of its code.

## License

MIT
