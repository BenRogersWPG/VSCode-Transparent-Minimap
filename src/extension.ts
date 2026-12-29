// The module 'vscode' contains the VS Code extensibility API. Import the module and reference it with the alias vscode:
import * as vscode from 'vscode';
import { ConfigurationTarget } from 'vscode';
import {
	ColorCustomizations,
	computeApplyColorUpdate,
	computeRemoveColorUpdate,
	DEFAULT_ENABLE_TRANSPARENT_MINIMAP,
	DEFAULT_MINIMAP_COLOR,
	DEFAULT_TRANSPARENCY_LEVEL,
	formatMinimapColor,
	hasWorkspaceSettingOverride,
	normalizeSettingsScope,
	planColorCustomizationUpdates
} from './settingsManager';

// this method is called when the extension is activated:
export async function activate(context: vscode.ExtensionContext) {

	// Notify the user that the extension has been activated successfully:
	console.log('Thank you for installing Transparent Minimap, the extension is now active!');

	// Register a command to refresh the minimap settings:
	context.subscriptions.push(vscode.commands.registerCommand('TransparentMinimap.refreshSettings', async () => {
		await new Promise(resolve => setTimeout(resolve, 1000));
		await refreshSettings(true);
	}));

	// Register a command to update a setting (update transparency), which is used in the extension's walkthrough:
	context.subscriptions.push(vscode.commands.registerCommand('TransparentMinimap.updateTransparency', async () => {
		await new Promise(resolve => setTimeout(resolve, 1000));
		vscode.commands.executeCommand('workbench.action.openSettings', 'TransparentMinimap.transparencyLevel');
		vscode.window.showInformationMessage(`Adjust the minimap transparency. 00 is full transparent, 88 is half, FF is no transparency.`);
	}));

	// Register a command to update a setting (update color), which is used in the extension's walkthrough:
	context.subscriptions.push(vscode.commands.registerCommand('TransparentMinimap.updateColor', async () => {
		await new Promise(resolve => setTimeout(resolve, 1000));
		vscode.commands.executeCommand('workbench.action.openSettings', 'TransparentMinimap.minimapColor');
		vscode.window.showInformationMessage(`Adjust the minimap color. eg. 000000 no color, 00ff00 is full green`);
	}));

	try {
		await refreshSettings();
	} catch (error) {
		console.error('Transparent Minimap: Failed to refresh settings on startup:', error);
	}
}

/**Function to perform the minimap update without needing to restart VS Code
	 * @param {boolean} manual - If the refresh is user-initiated via command*/
export async function refreshSettings(manual: boolean = false) {
	// Get extension settings and minimap settings from configuration preferences
	const transparentConfig = vscode.workspace.getConfiguration('TransparentMinimap');
	const transparencyLevel: string = transparentConfig.get<string>('transparencyLevel') ?? DEFAULT_TRANSPARENCY_LEVEL;
	const minimapColor: string = transparentConfig.get<string>('minimapColor') ?? DEFAULT_MINIMAP_COLOR;
	const enableMinimapTransparency: boolean = transparentConfig.get<boolean>('enableTransparentMinimap') ?? DEFAULT_ENABLE_TRANSPARENT_MINIMAP;
	const settingsScope = normalizeSettingsScope(transparentConfig.get<string>('settingsScope'));

	const rootConfig = vscode.workspace.getConfiguration();
	const colorCustomizationsInspection = rootConfig.inspect<ColorCustomizations>('workbench.colorCustomizations');
	const minimapConfig: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration('editor.minimap.enabled');

	// Warn user if minimap is disabled:
	if (minimapConfig.get('editor.minimap.enabled') === false && !manual) {
		const messageResponse = await vscode.window.showWarningMessage(`Minimap is disabled`, 'Enable Minimap');
		if (messageResponse === "Enable Minimap") {
			vscode.commands.executeCommand('workbench.action.openSettings', 'editor.minimap.enabled');
			vscode.window.showInformationMessage(`Check the checkbox to enable the minimap`);
		}
	}

	const hasWorkspace = Boolean(
		(vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) ||
		vscode.workspace.workspaceFile !== undefined
	);
	const hasWorkspaceOverrides = hasWorkspaceSettingOverride([
		transparentConfig.inspect('transparencyLevel'),
		transparentConfig.inspect('minimapColor'),
		transparentConfig.inspect('enableTransparentMinimap')
	]);

	const desiredColor = formatMinimapColor(minimapColor, transparencyLevel);
	const operations = planColorCustomizationUpdates({
		enabled: enableMinimapTransparency,
		desiredColor,
		settingsScope,
		hasWorkspace,
		hasWorkspaceOverrides,
		globalColorCustomizations: colorCustomizationsInspection?.globalValue,
		workspaceColorCustomizations: colorCustomizationsInspection?.workspaceValue
	});

	for (const operation of operations) {
		const target = operation.target === 'workspace'
			? ConfigurationTarget.Workspace
			: ConfigurationTarget.Global;
		await rootConfig.update('workbench.colorCustomizations', operation.value, target);
	}

	// If minimap transparency is disabled, notify user on manual refresh and exit:
	if (!enableMinimapTransparency) {
		if (manual) {
			const messageResponse = await vscode.window.showInformationMessage(`Minimap settings reverted to normal`, 'Enable Minimap Transparency');
			if (messageResponse === "Enable Minimap Transparency") {
				vscode.commands.executeCommand('workbench.action.openSettings', 'TransparentMinimap.enableTransparentMinimap');
				vscode.window.showInformationMessage(`Check the checkbox to enable the minimap transparency`);
			}
		}
		return;
	}

	// Display a message to the user that the settings have been successfully refreshed if manually performed:
	if (manual) {
		// Check if user entered custom minimap color, but left transparency level at 00. Warn user if so with a button to adjust transparency.
		if (minimapColor !== DEFAULT_MINIMAP_COLOR) {
			if (transparencyLevel === DEFAULT_TRANSPARENCY_LEVEL) {
				const transparencyResponse = await vscode.window.showWarningMessage(
					`Minimap color has been requested, but transparency set to '00'. You must increase the opacity in order for the color to show`,
					'Fix This'
				);
				if (transparencyResponse === "Fix This") {
					vscode.commands.executeCommand('workbench.action.openSettings', 'TransparentMinimap.transparencyLevel');
					vscode.window.showInformationMessage(`Adjust the minimap transparency to something higher than '00'. Try '88'`);
				}
			} else {
				vscode.window.showInformationMessage(`Minimap appearance has been successfully refreshed`);
			}
		} else {
			vscode.window.showInformationMessage(`Minimap appearance has been successfully refreshed.`);
		}
	}
}

// Define an action to perform when running the method manipulateMinimapTransparency():
export enum ActionType {
	Write,
	Update,
	Delete
}

/**Function to write, update or remove minimap transparency from settings.json
 * @param {ActionType} action - Action enum to perform (write, update, delete)
 * @param {string} color - Desired hex color of the minimap
 * @param {WorkspaceConfiguration | ColorCustomizations} existingColorCustomizations - Existing colorCustomizations settings to retain (only for update and delete actions)
 * @param {ConfigurationTarget} target - Target settings scope (defaults to Global user settings) */
export async function manipulateMinimapTransparency(
	action: ActionType,
	color: string,
	existingColorCustomizations?: vscode.WorkspaceConfiguration | ColorCustomizations,
	target: ConfigurationTarget = ConfigurationTarget.Global
) {
	const rootConfig = vscode.workspace.getConfiguration();
	const inspected = rootConfig.inspect<ColorCustomizations>('workbench.colorCustomizations');
	const scopedExisting = target === ConfigurationTarget.Workspace
		? inspected?.workspaceValue
		: inspected?.globalValue;

	if (action === ActionType.Write) {
		const decision = computeApplyColorUpdate(undefined, color);
		if (!decision.shouldUpdate) {
			return;
		}
		return await rootConfig.update(
			'workbench.colorCustomizations',
			decision.nextValue,
			target
		);
	}

	const baseColors = existingColorCustomizations ?? scopedExisting;
	if (action === ActionType.Update) {
		const decision = computeApplyColorUpdate(baseColors, color);
		if (!decision.shouldUpdate) {
			return;
		}
		return await rootConfig.update(
			'workbench.colorCustomizations',
			decision.nextValue,
			target
		);
	}

	if (action === ActionType.Delete) {
		const decision = computeRemoveColorUpdate(baseColors);
		if (!decision.shouldUpdate) {
			return;
		}
		return await rootConfig.update(
			'workbench.colorCustomizations',
			decision.nextValue,
			target
		);
	}
}

// Extension is deactivated
export function deactivate() { }
