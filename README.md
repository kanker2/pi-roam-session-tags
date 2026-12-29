# Session tags

Colour tags on [Pi Roam](https://pi.dev) sessions, shared by everyone who can open the session. Tagged sessions are
grouped by colour at the top of the Coding sidebar, so you find what is urgent, waiting or done at a glance.

| Groups folded | Groups open |
|---|---|
| <img src="images/groups-folded.png" width="303" alt="The Coding sidebar with three folded tag groups, Urgent, Waiting for review and Done, each with its number of sessions, above the list of sessions"> | <img src="images/groups-open.png" width="303" alt="The same sidebar with Urgent and Waiting for review open: each lists its tagged sessions, and Fix login redirect is in both"> |

- Seven colours. A session can have more than one.
- A tag belongs to the session, not to the person who set it. Changes show for everyone at once.
- Owners can give each colour a name.

## Install

It needs Pi Roam 1.10 or later. Open **Plugins → Add plugin** and enter `git:github.com/kanker2/pi-roam-session-tags`,
or run:

```sh
pi-roam plugin install git:github.com/kanker2/pi-roam-session-tags
```

It adds its own **Tags…** item. Turn off other plugins that add one, such as `vantuh.tags`. Tags set with another
plugin are not imported.

## Use

### Tag a session

Open the session's menu (**⋯**) in the Coding sidebar and select **Tags…**. Then turn each colour on or off.

<img src="images/menu.png" width="303" alt="The menu of a session in the sidebar, with the item Tags… between Share… and Settings">

<img src="images/tags.png" width="520" alt="The Tags sheet: a switch for each of the seven colours, with Waiting for review turned on, and Edit names below">

### Find tagged sessions

The sidebar shows one group per tag in use, above the other sessions. A session with two tags is in both groups. The
groups start folded, with their number of sessions. Select a group's name to open or fold it: each person's choice, kept
on their device.

### Name the tags

An owner can select **Tags… → Edit names**. The names are the same for everyone. Leave one empty to use the colour's
name.

<img src="images/edit-names.png" width="520" alt="Edit names: a text field for each colour, with Red named Urgent, Yellow named Waiting for review and Green named Done">

## Who can do what

| Action | Who |
|---|---|
| See a session's tags | People who can open the session |
| Change a session's tags | People who can edit the session (the ones who can rename it) |
| Name the tags | Owners |

The page of each signed-in person receives the tag names and the ids of the tagged sessions. An id does not show the
name, the content or the tags of a session that the person can't open.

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
