# Folder Dividers

Add a line above any file or folder in Obsidian’s built-in file explorer. Give it a label such as **Fieldwork**, drag it to a new spot, or leave it blank. Your files stay in their original folders and keep their sort order.

> **AI disclosure**
>
> I used AI to generate this plugin’s code. The plugin runs locally in Obsidian and never sends your notes to an AI service.

![Adding a divider above Journal, labeling it Fieldwork, and dragging it above Routes.](./assets/folder-dividers.gif)

[Download the walkthrough (MP4, 16 seconds)](https://github.com/JacobHamelMottiez/Folder-Dividers/raw/refs/heads/main/assets/folder-dividers.mp4)

## Install from GitHub

Requires Obsidian 1.7.2 or later. Folder Groups is optional.

1. Open the [latest release](https://github.com/JacobHamelMottiez/Folder-Dividers/releases/latest). Under **Assets**, download `main.js`, `manifest.json` and `styles.css`.
2. Close Obsidian. In your vault’s configuration folder (usually `.obsidian`), create `plugins/folder-dividers` if needed. Put all three files directly in that folder.
3. Reopen the vault. In **Settings → Community plugins**, turn on community plugins if needed, then enable **Folder Dividers**.

For a manual update, replace the same three files and keep `data.json` to preserve your dividers.

## Use the plugin

| Action | How |
| --- | --- |
| Add a line above a file or folder | Open the item’s context menu and select **Add divider above**. |
| Find a folder by name | Run **Folder Dividers: Add divider** from the command palette or click **Add divider** in the file explorer toolbar. |
| Label a line | Click the line, choose **Add label**, enter up to 60 characters and save. To clear it, choose **Edit label** and save an empty label. |
| Move a line | Drag it onto a file or folder in the same pane. Press **Escape** to cancel. You can also click the line and choose **Move divider** to pick a folder. |
| Remove a line | Click it and select **Remove divider**. |
| Manage hidden lines | Open **Settings → Folder Dividers** to edit, move or remove saved dividers. |

Each position holds one divider. The picker lists folders and visible group positions. For individual files, use the file explorer context menu or drag a line onto a file.

### How dividers follow folders

In this sample vault, **Fieldwork** stays above **02 Routes** even if you change the sort order. Click a line to add or edit its label, move it, or remove it.

![The file explorer with Fieldwork and Reference dividers and the menu for an unlabeled line.](./assets/divider-menu.png)

### What to expect

- A divider appears when its target row is shown. Expand the parent folder or group to reveal it.
- While enabled, the plugin follows renames and moves reported by Obsidian. Deleting a file or folder also removes dividers attached to it and its descendants.
- If a group or shortcut disappears, or you rename a target while the plugin is disabled, use **Settings → Folder Dividers** to move or remove any leftover line.
- Layout changes in Obsidian, themes or plugins that replace the built-in file explorer can affect where lines appear.

## Privacy

Folder Dividers works offline. It reads file and folder paths, listens for renames and deletions, and saves divider IDs, paths, group IDs and labels in its own `data.json` in the vault’s configuration folder. It does not read note contents, edit notes or send data over the network. If you sync plugin settings, your sync provider may copy this file.

## Support development

If Folder Dividers makes your vault easier to navigate, you can [buy me a coffee][coffee] to support my work. Thank you!

[<img src="./assets/black-button.png" alt="Buy Me a Coffee" width="180">][coffee]

[coffee]: https://buymeacoffee.com/jacobhamelmottiez

## Development

Use Node.js 24 and npm. From the repository root, run these commands in order.

```sh
npm ci
npm run lint
npm test
npm run build
node scripts/check-release.mjs
```

The linter checks the TypeScript and manifest against Obsidian’s recommended rules. The tests cover saved data, moves, duplicate positions and renames. The build type-checks the TypeScript in `src/` and bundles it into `main.js`. Copy that file, `manifest.json` and `styles.css` into a test vault as described above.

### Smoke test in a temporary vault

1. Create two folders and a note. Place a divider above one folder, add a label, then drag the divider to the note. Verify that the note stays in place.
2. Rename the note and its parent folder. Restart Obsidian and confirm the label still appears above the note.
3. Disable the plugin and check that the toolbar button and lines disappear. Re-enable it, remove the line and verify that the note remains.
4. If you use Folder Groups, add a folder to two groups. Add a divider above just one shortcut and check that the other group and the original folder are unchanged.

## Acknowledgment

Thanks to Andrew McGivery for [Ribbon Divider](https://github.com/andrewmcgivery/obsidian-ribbon-divider). Its draggable separators for Obsidian’s ribbon inspired the dividers in the file explorer.

## License

[MIT](LICENSE)
