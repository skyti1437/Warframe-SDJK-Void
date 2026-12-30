# SDJK Void · Warframe for AstrBot v1.6.0

[简体中文](https://github.com/skyti1437/Warframe-SDJK-Void/blob/main/README.md) · **English** · [Changelog](https://github.com/skyti1437/Warframe-SDJK-Void/blob/main/CHANGELOG.en.md) · [Report an issue](https://github.com/skyti1437/Warframe-SDJK-Void/issues)

Start with a Warframe query in WebChat, narrow down sellers on the card or edit a Riven and rerun a build. Use the same commands in QQ and other chats for image or text replies. A standalone card skin is also available for compatible installations that only need a visual change.

| I have 40 minutes | What can I get this week? |
| --- | --- |
| ![Timed mission plan with an ordered list of tasks](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/session-en.png) | ![Natahgasa with quantities and resource costs](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/weekly-en.png) |
| `today 40m -en` estimates how much you can fit into a session. | `natahgasa -en` shows the timestamp, quantities and materials. |

The plan uses sample progress. The shop card shows a community snapshot from December 28, 2026. Check this week's prices in the game before spending resources.

## Your first few commands

Try `wfhelp -en`. There are **66 main commands**. Help lists the ones enabled for this chat. Mention the bot first if the platform requires it. In official QQ groups, help buttons fill the composer. Review the command and send it to run it.

| Goal | Send | What to look for |
| --- | --- | --- |
| Catch a mission | `timers -en` or `fissures steel survival -en` | Remaining time, era and mission type |
| Complete a set | `foundry Volt Prime -en` or `parts Wisp Prime Systems Blueprint -en` | Record a missing part and find its relic |
| Plan a relic run | `wfplan Wisp -en` | Set your squad size, rounds and Void Trace budget |
| Find a mod | `drops Hammer Shot -en` or `wm Serration -en` | Drop sources and current asking prices |
| Check a Riven | `wr Rubico -en` or `rivenranges Rubico Prime 3+1- -en` | Compare listings and stat ranges |
| Save progress | `checklist -en` or `mastery -en` | Mark completed tasks by hand |

**You control what other people see.** Plans accept 5–180 minutes. Durations are estimates. A group plan uses public information by default. Add `mine` to include selected personal goals in that chat, or ask in private. Use `public` to omit personal records in a direct message. Planning leaves your checklist unchanged. The plugin has no access to your game account or inventory.

Use `-w` for text, `-t` for an image and `-2` for page two. The command language and reply language are independent. For example, `裂隙 -en` returns the fissure list in English.

## Continue from a result

| Open | What you can do |
| --- | --- |
| Query card | Filter the current page, sort sellers or refresh a shop. Searching for `Tenet Agendus` also finds its Simplified Chinese entry |
| Fissure watch | Narrow the list and confirm the conditions before subscribing |
| Player tools and collection | Check drops, plan a session and update your own missing parts or mastery |
| Loadout studio and comparison | Change mods, Riven stats or targets, then compare both builds under the same conditions. Cancelling an explanation keeps the results |
| Relic expedition in AstrBot extensions | Set your target, rounds, squad and budget. Live price and fissure lookups are optional |
| Admin console | Drag or zoom the map, then use arrow keys on a selected node. Press `/` outside an input or use `Ctrl / ⌘ + K` to search. A flat map is available with 3D disabled |

Interactive cards check the original user and chat. If a card has expired, send the command again. No additional keyword is required.

## Install or upgrade

Use Python 3.10+ and AstrBot `>=4.30.0,<5`. These steps install the standalone Void plugin. You can test it in WebChat before connecting another platform.

1. Keep a copy of the working plugin, its settings and `data/plugin_data/astrbot_plugin_sdjk_void/`. Enable one plugin for this command set at a time. Keep separate data directories when changing editions.
2. Install the **plugin ZIP** through AstrBot. For manual installation, put `metadata.yaml` directly inside `data/plugins/astrbot_plugin_sdjk_void/` and run `python -m pip install -r requirements.txt` in the host's Python environment from that directory.
3. Reload, send `wfhelp -en` and `timers -w -en`, then check the timestamps in the admin panel under **Data → Data sources**. Repeat a familiar command after upgrading. To roll back, disable the plugin, restore the matching version and backup, then enable it again.

New installs start with the Void layout. Upgrades keep the chosen layout, palettes and subscriptions. Scheduled updates, subscription delivery, live lookups in expeditions and automatic asset downloads all start off. Missing and expired shop data can still be fetched on demand.

## Languages, fonts and Wiki descriptions

English and Simplified Chinese are included. A suffix such as `-en`, `-cn` or `-tc` takes precedence over the chat and global settings. An admin can use `.language en` to set a chat default and `.language default` to inherit the global setting. The dashboard language is independent.

For Traditional Chinese cards, install **both** the language and font packs in **Maintenance**. Test with `fissures -tc`. For offline installation, open **Resource packs and offline import**. The panel shows the target version, filename and SHA-256.

| Purpose | Expected file | Release |
| --- | --- | --- |
| Traditional Chinese text | `locale-tc-1.1.1.zip` | [assets-v1.2.1](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.2.1) |
| Traditional Chinese fonts | `fonts-tc-1.0.0.zip` | [assets-v1.1.0](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.1.0) |
| Full Wiki descriptions | `wiki-intro-1.0.1.zip` | [assets-v1.2.1](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.2.1) |
| Extended Simplified Chinese fonts | `fonts-sc-enhanced-1.0.0.zip` | [assets-v1.0.0](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.0.0) |

![Resource panel showing the installed version and checksum](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/packs-en.png)

Select a pack and install it online, or download the exact release attachment. Keep the original filename and contents. Choose the local ZIP, confirm the import after validation, then refresh the status. If validation fails, download the expected attachment again. The repository source ZIP cannot be used as a resource pack.

## Customize your cards

Void includes Void, Atlas, Prism and a compact classic layout. Try Prism to make factions easier to spot in long tables, or Atlas for grouped summaries. Included layouts are ready to use.

Open **Appearance** and preview the 30-fissure example to check the table, then check section order on the timers card. Apply when ready. Layouts keep separate palettes and share this installation's background and clan badge. Long cards can extend the colors at the lower edge of the background.

- Use the base skin ZIP importer for a registered layout.
- Use the style importer for a shared JSON preset or a style ZIP. JSON needs an installed layout. The ZIP can include a verified base skin.
- Exports omit uploaded artwork and exclude the signature by default. A download link works once for 90 seconds. Export again if it expires. Reopen a stale panel after a reload or another administrator's save.

## Design a layout in Interface workshop

In **Create → Start from the card library**, search by name or command and select cards across collections. There are dedicated fields for 51 commands, depending on the reply. Try Tenet and Coda together, then adjust the weapon, element and bonus columns. Each new draft gets its own ID. Fill in the author and license before sharing.

Open **Appearance → Interface workshop v2 → Guide** and select **Open tutorial draft**. Group fissures by planet, move the faction label and preview 90 missions. Orbital Beacon and Ivory Index are also available as full starting points. Previews use synthetic data.

1. Import a layout ZIP or edit the fields, heading artwork and colors. Use **Export selected layouts** to share a single card. The export includes referenced artwork and credits. It excludes your personal background, clan emblem and chats.
2. Choose **Review & install**. Check the scope, author, license and digest. In **Library**, select the fissure card and apply it. Try `fissures -t` for an image, `fissures -w` for text or `fissures` for a supported WebChat view. Filtering a mission requires a separate confirmation to subscribe.
3. Use **Undo last change** or **Restore defaults** to return to the built-in interface. Removing a pack clears undo history. An update with the same ID needs a fresh selection of targets.

Void supports the fissure watch, build comparison, query board, player tools, collection, loadout studio and expedition views. Both editions can rearrange the dashboard, navigation and data sections. Layout packs contain declarations and optional PNGs. They cannot add actions or grant permissions. Check the author and artwork before sharing. Registered skins, styles and language packs keep their own importers.

## Check the source before acting

- **World state** shows its last successful read and the channel used under Data. If a section is missing, try its own command. When a local HTTP proxy assigns built-in hosts addresses in `198.18.0.0/15`, verify its DNS configuration before considering `builtin_proxy_dns`. Keep the private-network guard enabled.
- **Tenet, Coda, Acrithis and Natahgasa** rely on community updates. The Wiki, WFHelper and [bot-data snapshots](https://github.com/skyti1437/Warframe-SDJK-Bot/tree/bot-data) may share a source. Natahgasa resets on Monday at 00:00 UTC. A countdown alone cannot confirm new stock. Refresh to check for corrections. Unchanged records keep their original timestamp.
- **Markets** show asking prices. Check the timestamp, rank and seller status. Use `-r` for whisper text and confirm the listing in the game.
- **Simulations and build recommendations** require the [separate damage engine](https://github.com/skyti1437/warframe-damage-engine). Have an administrator check service compatibility and game data, then enable the desired commands. Run a fresh calculation after changing engines. Screenshot reading needs its own setup.

## Background activity and privacy

Scheduled game data updates and delivery to authorized chats have separate switches. Reload after enabling either. Turning delivery off stops it immediately and preserves saved subscriptions. Official QQ bots in this edition only reply to incoming messages, including in webhook mode. Queries keep working. These bots cannot create or renew subscriptions, send saved alerts, or deliver daily briefings.

1. If notifications are off, an administrator can enable authorized notifications and reload the plugin. If the panel says “Reload to enable”, the setting is already saved.
2. In a supported group, an administrator must also enable group notifications. The platform must permit delivery.
3. While notifications are off, existing records remain available. Members can check or cancel their subscriptions and administrators can turn off a daily briefing. New alerts and schedules are blocked. If the setting changes during a save, check the receipt for a pause notice.

The optional fissure and price lookup switches apply to relic expedition requests. Crop private information from screenshots before using configured vision services. Optional alignment diagnostics keep counts for the three most recent attempts in memory and are disabled by default.

## Troubleshooting

| Symptom | Try first |
| --- | --- |
| Help gets no response | Mention the bot, send `wfhelp -en` and check wake rules and per-chat settings |
| Missing images or buttons | Compare `fissures -w -en` and `fissures -t -en`, then check the platform's image and Markdown support |
| Missing glyphs | Check both the language and font versions in Maintenance |
| Yesterday's stock after reset | Check the original timestamp and allow time for community updates |
| ZIP rejected | Match the file to the correct importer for resources, skins or shared styles |

[Report a problem](https://github.com/skyti1437/Warframe-SDJK-Void/issues) with the plugin and AstrBot versions, platform, language, steps and expected result. Replace personal command arguments with sample values. Crop screenshots and share only relevant error lines. Remove account and chat IDs, QR codes, tokens, private addresses and local paths. Keep full logs and configuration backups private.

## Offline checks

Use a full source checkout and Python 3.10 or later, preferably in a virtual environment. Both editions ship the same tests, fixtures and verification tools in their source repositories. Installation archives contain runtime files only.

```sh
python -m pip install -r requirements.txt -r scripts/requirements-dev.txt
python -B tests/test_distribution.py --projected
python -B tests/test_core_boundary.py --each
python -B scripts/run_checks.py all
```

- The distribution check covers plugin identity, views, 66 commands, 132 examples, player tools, short-session planning, data sources and style sharing.
- The boundary check loads each business module independently with the interface unavailable.
- The full check reports regression and data health results separately. Replace `all` with `regression` for code checks alone. Install Node.js and Chrome or Chromium for interaction and layout tests. Set `SDJK_AUDIT_PACKS` to a directory of offline asset packs for language and font checks. Review any skipped checks in the report.

The fixtures use temporary directories and do not require game credentials. Include the output mode (text or image) when reporting a test problem.

## License and credits

Code is licensed under GPL-3.0. See [third-party notices](THIRD_PARTY_NOTICES.md) for data and artwork credits. This non-commercial fan project is independent of Digital Extremes.
