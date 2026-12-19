import { FuzzySuggestModal, Menu, Modal, PluginSettingTab, Setting, setIcon } from 'obsidian';
import type { App, FuzzyMatch } from 'obsidian';
import { key } from './dividers';
import type { Anchor, Divider } from './dividers';
import type FolderDividers from './main';

type Choice = Anchor & { name: string };

export class PositionPicker extends FuzzySuggestModal<Choice> {
    constructor(private plugin: FolderDividers, private moving?: Divider) {
        super(plugin.app);
        this.setPlaceholder(moving ? 'Move divider above…' : 'Add divider above…');
    }

    getItems() {
        const rows = new Map<string, Choice>();
        for (const row of this.plugin.visibleGroups()) rows.set(key(row), row);
        const folders = this.app.vault.getAllFolders(false);
        folders.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
        for (const folder of folders) {
            const choice = { group: '', path: folder.path, name: folder.path };
            rows.set(key(choice), choice);
        }
        for (const item of this.plugin.items) rows.delete(key(item));
        return [...rows.values()];
    }

    getItemText(choice: Choice) { return choice.name; }

    renderSuggestion(match: FuzzyMatch<Choice>, el: HTMLElement) {
        el.addClass('fd-choice');
        setIcon(el.createSpan(), match.item.path ? 'folder' : 'layers');
        el.createSpan({ text: match.item.name });
    }

    onChooseItem(choice: Choice) { this.plugin.put(choice, this.moving); }
}

export class LabelEditor extends Modal {
    constructor(private plugin: FolderDividers, private item: Divider) {
        super(plugin.app);
    }

    onOpen() {
        this.setTitle('Divider label');
        const form = this.contentEl.createEl('form', { cls: 'fd-form' });
        const input = form.createEl('input', { type: 'text', placeholder: 'Optional label',
            attr: { 'aria-label': 'Divider label', maxlength: '60' } });
        input.value = this.item.label;
        const buttons = form.createDiv({ cls: 'modal-button-container' });
        buttons.createEl('button', { text: 'Cancel', attr: { type: 'button' } }).onclick = () => this.close();
        buttons.createEl('button', { text: 'Save', cls: 'mod-cta', attr: { type: 'submit' } });
        form.onsubmit = event => {
            event.preventDefault();
            this.item.label = input.value.trim();
            this.plugin.save();
            this.close();
        };
        input.focus();
        input.select();
    }
}

export function showMenu(plugin: FolderDividers, item: Divider, button: HTMLElement) {
    const menu = new Menu();
    menu.addItem(option => option.setTitle(item.label ? 'Edit label' : 'Add label')
        .setIcon('pencil').onClick(() => plugin.edit(item)));
    menu.addItem(option => option.setTitle('Move divider').setIcon('move-vertical')
        .onClick(() => plugin.pick(item)));
    menu.addSeparator();
    menu.addItem(option => option.setTitle('Remove divider').setIcon('trash-2')
        .onClick(() => plugin.remove(item)));
    const rect = button.getBoundingClientRect();
    menu.showAtPosition({ x: rect.left + 10, y: rect.bottom }, button.ownerDocument);
}

type DividerSetting = {
    name: string;
    desc?: string;
    searchable?: boolean;
    render: (row: Setting) => void;
};

export class DividerSettings extends PluginSettingTab {
    // Present on the base class starting with Obsidian 1.13.
    declare update?: () => void;

    constructor(app: App, private owner: FolderDividers) { super(app, owner); }

    getSettingDefinitions(): DividerSetting[] {
        const owner = this.owner;
        const settings: DividerSetting[] = [{
            name: 'Position a divider',
            desc: 'Choose a folder here or use the file explorer menu to add a divider above a file.',
            render: row => {
                row.addButton(b => b.setButtonText('Add divider').setCta().onClick(() => owner.pick()));
            }
        }];
        const names = new Map(owner.visibleGroups().filter(g => !g.path).map(g => [g.group, g.name]));
        for (const item of owner.items) {
            const group = item.group ? names.get(item.group) ?? 'Folder group' : '';
            const target = [group, item.path].filter(Boolean).join(' / ');
            settings.push({
                name: item.label || 'Above ' + target,
                desc: item.label ? 'Above ' + target : undefined,
                searchable: false,
                render: row => {
                    row.addExtraButton(b => b.setIcon('pencil').setTooltip('Edit label').onClick(() => owner.edit(item)))
                        .addExtraButton(b => b.setIcon('move-vertical').setTooltip('Move divider').onClick(() => owner.pick(item)))
                        .addExtraButton(b => b.setIcon('trash-2').setTooltip('Remove divider').onClick(() => owner.remove(item)));
                }
            });
        }
        return settings;
    }

    // The same definitions drive the imperative tab on Obsidian before 1.13.
    display() {
        this.containerEl.empty();
        for (const setting of this.getSettingDefinitions()) {
            const row = new Setting(this.containerEl).setName(setting.name);
            if (setting.desc) row.setDesc(setting.desc);
            setting.render(row);
        }
    }

    refresh() {
        if (this.update) this.update();
        else if (this.containerEl?.isConnected) this.display();
    }
}
