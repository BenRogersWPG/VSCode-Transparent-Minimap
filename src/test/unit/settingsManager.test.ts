import * as assert from 'assert';
import {
	computeApplyColorUpdate,
	computeRemoveColorUpdate,
	formatMinimapColor,
	hasWorkspaceSettingOverride,
	normalizeSettingsScope,
	planColorCustomizationUpdates,
	resolveTargetScope
} from '../../settingsManager';

suite('SettingsManager Unit Test Suite', () => {
	test('normalizeSettingsScope defaults to global for undefined or invalid values', () => {
		assert.strictEqual(normalizeSettingsScope(undefined), 'global');
		assert.strictEqual(normalizeSettingsScope('global'), 'global');
		assert.strictEqual(normalizeSettingsScope('workspace'), 'workspace');
		assert.strictEqual(normalizeSettingsScope('invalid'), 'global');
		assert.strictEqual(normalizeSettingsScope(123), 'global');
	});

	test('formatMinimapColor builds 8-digit hex string', () => {
		assert.strictEqual(formatMinimapColor('000000', '00'), '#00000000');
		assert.strictEqual(formatMinimapColor('FF0000', '88'), '#FF000088');
	});

	test('hasWorkspaceSettingOverride detects workspace and workspaceFolder values only', () => {
		assert.strictEqual(hasWorkspaceSettingOverride([undefined, { globalValue: '00' }]), false);
		assert.strictEqual(hasWorkspaceSettingOverride([{ workspaceValue: '88' }]), true);
		assert.strictEqual(hasWorkspaceSettingOverride([{ workspaceFolderValue: 'FF0000' }]), true);
		assert.strictEqual(hasWorkspaceSettingOverride([{ workspaceValue: false }]), true);
	});

	test('resolveTargetScope defaults to global and only uses workspace when explicitly requested or overridden', () => {
		assert.strictEqual(
			resolveTargetScope({ settingsScope: 'global', hasWorkspace: true, hasWorkspaceOverrides: false }),
			'global'
		);
		assert.strictEqual(
			resolveTargetScope({ settingsScope: 'workspace', hasWorkspace: true, hasWorkspaceOverrides: false }),
			'workspace'
		);
		assert.strictEqual(
			resolveTargetScope({ settingsScope: 'global', hasWorkspace: true, hasWorkspaceOverrides: true }),
			'workspace'
		);
		assert.strictEqual(
			resolveTargetScope({ settingsScope: 'workspace', hasWorkspace: false, hasWorkspaceOverrides: true }),
			'global'
		);
	});

	test('opening a new workspace with default settings writes only to global and never to workspace', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: undefined,
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: {
					'minimap.background': '#00000000',
					'scrollbar.shadow': '#00000000'
				}
			}
		]);
	});

	test('skips redundant write when global already matches desired color', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'editor.background': '#1e1e1e',
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, []);
	});

	test('updates global with non-default color while preserving unrelated and theme-scoped entries', () => {
		const existingGlobal = {
			'editor.background': '#1e1e1e',
			'[Default Dark+]': {
				'sideBar.background': '#252526'
			},
			'minimap.background': '#00000000',
			'scrollbar.shadow': '#00000000'
		};

		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#FF000088',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: existingGlobal,
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: {
					'editor.background': '#1e1e1e',
					'[Default Dark+]': {
						'sideBar.background': '#252526'
					},
					'minimap.background': '#FF000088',
					'scrollbar.shadow': '#FF000088'
				}
			}
		]);
		assert.strictEqual(existingGlobal['minimap.background'], '#00000000');
	});

	test('writes to workspace only when settingsScope is explicitly workspace without leaking global colors', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#00FF0088',
			settingsScope: 'workspace',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'editor.background': '#1e1e1e',
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'statusBar.background': '#333333'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'workspace',
				value: {
					'statusBar.background': '#333333',
					'minimap.background': '#00FF0088',
					'scrollbar.shadow': '#00FF0088'
				}
			}
		]);
	});

	test('writes to workspace when workspace-level TransparentMinimap overrides exist', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#11223388',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: true,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'workspace',
				value: {
					'minimap.background': '#11223388',
					'scrollbar.shadow': '#11223388'
				}
			}
		]);
	});

	test('skips redundant workspace write when workspace already matches desired color', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#11223388',
			settingsScope: 'workspace',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: undefined,
			workspaceColorCustomizations: {
				'minimap.background': '#11223388',
				'scrollbar.shadow': '#11223388'
			}
		});

		assert.deepStrictEqual(operations, []);
	});

	test('disabling globally removes managed keys from global without creating workspace settings', () => {
		const operations = planColorCustomizationUpdates({
			enabled: false,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: undefined
			}
		]);
	});

	test('disabling globally preserves other color customizations and skips untouched workspace', () => {
		const operations = planColorCustomizationUpdates({
			enabled: false,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'editor.background': '#1e1e1e',
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'statusBar.background': '#333333'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: {
					'editor.background': '#1e1e1e'
				}
			}
		]);
	});

	test('disabling globally cleans legacy workspace keys if they already exist while preserving other workspace keys', () => {
		const operations = planColorCustomizationUpdates({
			enabled: false,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'statusBar.background': '#333333',
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: undefined
			},
			{
				target: 'workspace',
				value: {
					'statusBar.background': '#333333'
				}
			}
		]);
	});

	test('disabling via workspace override cleans only workspace and does not remove global settings', () => {
		const operations = planColorCustomizationUpdates({
			enabled: false,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: true,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'minimap.background': '#FF000088',
				'scrollbar.shadow': '#FF000088'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'workspace',
				value: undefined
			}
		]);
	});

	test('disabling when no managed keys exist anywhere performs zero updates', () => {
		const operations = planColorCustomizationUpdates({
			enabled: false,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'editor.background': '#1e1e1e'
			},
			workspaceColorCustomizations: undefined
		});

		assert.deepStrictEqual(operations, []);
	});

	test('computeApplyColorUpdate updates when only one of the managed keys matches', () => {
		const decision = computeApplyColorUpdate({ 'minimap.background': '#00000000' }, '#00000000');
		assert.deepStrictEqual(decision, {
			shouldUpdate: true,
			nextValue: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			}
		});
	});

	test('computeRemoveColorUpdate returns shouldUpdate false for empty or unrelated objects', () => {
		assert.deepStrictEqual(computeRemoveColorUpdate(undefined), { shouldUpdate: false });
		assert.deepStrictEqual(computeRemoveColorUpdate({}), { shouldUpdate: false });
		assert.deepStrictEqual(computeRemoveColorUpdate({ 'editor.background': '#000' }), { shouldUpdate: false });
	});

	test('switching settingsScope back from workspace to global removes stale workspace managed keys', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'minimap.background': '#FF000088',
				'scrollbar.shadow': '#FF000088'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'workspace',
				value: undefined
			}
		]);
	});

	test('removing workspace TransparentMinimap overrides cleans stale workspace keys while preserving other and theme-scoped workspace entries', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#00000000',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			workspaceColorCustomizations: {
				'statusBar.background': '#333333',
				'[Default Dark+]': {
					'sideBar.background': '#252526'
				},
				'minimap.background': '#11223388',
				'scrollbar.shadow': '#11223388'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'workspace',
				value: {
					'statusBar.background': '#333333',
					'[Default Dark+]': {
						'sideBar.background': '#252526'
					}
				}
			}
		]);
	});

	test('upgrading from legacy version updates global color and cleans stale legacy workspace keys so global takes effect', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#FF000088',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: undefined,
			workspaceColorCustomizations: {
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: {
					'minimap.background': '#FF000088',
					'scrollbar.shadow': '#FF000088'
				}
			},
			{
				target: 'workspace',
				value: undefined
			}
		]);
	});

	test('global mode does not touch clean workspace with unrelated color customizations', () => {
		const operations = planColorCustomizationUpdates({
			enabled: true,
			desiredColor: '#FF000088',
			settingsScope: 'global',
			hasWorkspace: true,
			hasWorkspaceOverrides: false,
			globalColorCustomizations: undefined,
			workspaceColorCustomizations: {
				'statusBar.background': '#333333',
				'[Default Dark+]': {
					'sideBar.background': '#252526'
				}
			}
		});

		assert.deepStrictEqual(operations, [
			{
				target: 'global',
				value: {
					'minimap.background': '#FF000088',
					'scrollbar.shadow': '#FF000088'
				}
			}
		]);
	});
});
