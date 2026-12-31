# SDJK Void changelog

[简体中文](https://github.com/skyti1437/Warframe-SDJK-Void/blob/main/CHANGELOG.md) · **English**

## v1.6.2

- Arbitration schedules are saved locally and refreshed weekly. Queries use the saved schedule while it still covers the current time. If the first download fails, the next query can retry immediately.
- The plugin preloads the item and Riven weapon catalogs at startup and reuses them after a reload. A forced refresh fetches fresh data. Timers, alerts and calendar queries only load the item catalog when they need a missing name.
- Fixed missed replies to `/帮助` and `/wfhelp` when a submenu used the same command. AstrBot still handles `/help`.
- Alerts and daily briefings now check the profile assigned to the destination chat. Disabling the plugin in that profile pauses delivery and keeps existing subscriptions.

## v1.6.1

- Fixed a restriction that blocked alerts and daily briefings for official QQ bots, including webhook connections. Authorized groups can now create, renew and receive alerts.
- Upgrades preserve your notification switches and saved subscriptions. New installs still default to notifications off. Enable authorized notifications, reload the plugin, enable notifications in the target group and ask its owner to allow the bot to initiate messages. Review existing schedules if both switches were already on.
- If AstrBot has not recognized the QQ group after a restart, the panel asks you to mention the bot with `wfhelp` in the group. A pending briefing is not marked as sent.
- If an adapter explicitly disallows proactive delivery, saved alerts stay available to view or cancel without attempting delivery.

## v1.6.0

**Continue a query in WebChat without retyping the command.**

- Use **Appearance → Interface workshop v2** to create, preview and share layouts for cards, existing views and the dashboard. Apply them individually and undo the last change. Atlas, Void, Prism and shared styles keep their original import path.
- Cancelling a background task during a retry clears its next run time and keeps the last failure for diagnosis.
- Search across collections and customize dedicated fields for 51 commands. Add or remove cards without losing your draft’s theme. Long headings now adapt to the available width.
- Filter and sort the current page of listings, refresh results or adjust a loadout for another calculation. Interactive views include collections, player tools and relic expeditions. Other chats receive images or text.
- Preview Void, Atlas, Prism or the compact layout. Each has its own palette. Share styles as JSON or ZIP. Uploaded backgrounds and clan badges stay on the local installation.
- Use `today 40m` for a timed plan. Group plans use public information by default. Adding `mine` shares the selected personal goals in that conversation.
- Natahgasa, Acrithis, Tenet and Coda now refresh missing or expired data on demand. Unchanged data retains its timestamp. Fixed a missed notification when a partial rotation failure recovered.
- **Upgrading**　New installs sync bot-data snapshots by default and preserve existing opt-outs. Extended updates and notifications are separate and start off. Existing subscriptions are kept. Enable delivery explicitly and reload if needed. Void only replies to incoming messages on official QQ bots.
- Fixed daily briefings attempting delivery on reply-only QQ channels. Chat and fissure cards explain when notifications are off or a reload is pending. The dashboard offers only the actions available to each chat.
- Shops, weapon rotations and expiring events in the digest now show a single countdown. Snapshot dates and rotation intervals remain visible.
- Simplified Chinese results now show translated names once. The interactive query card still accepts English weapon and synthesis target names. Short open-world timers retain seconds. Traditional Chinese lookups show identical translations once while retaining distinct meanings.
- Under Maintenance, install Traditional Chinese, fonts and Wiki descriptions online or import the exact release ZIP. Check the active and target versions after import.

## v1.5.0

Introduces 66 direct commands, weekly wares, player tools, rank-aware price trends, loadout comparison, interactive views, card layouts and an operations console.
