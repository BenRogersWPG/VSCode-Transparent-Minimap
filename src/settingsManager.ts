export const MANAGED_COLOR_KEYS = ['minimap.background', 'scrollbar.shadow'] as const;

export const DEFAULT_TRANSPARENCY_LEVEL = '00';
export const DEFAULT_MINIMAP_COLOR = '000000';
export const DEFAULT_ENABLE_TRANSPARENT_MINIMAP = true;
export const DEFAULT_SETTINGS_SCOPE: SettingsScope = 'global';

export type SettingsScope = 'global' | 'workspace';

export type ColorCustomizations = Record<string, unknown>;

export interface ConfigurationInspectLike<T> {
	globalValue?: T;
	workspaceValue?: T;
	workspaceFolderValue?: T;
}

export interface ColorUpdateDecision {
	shouldUpdate: boolean;
	nextValue?: ColorCustomizations;
}

export interface SettingsUpdateOperation {
	target: SettingsScope;
	value: ColorCustomizations | undefined;
}

export interface PlanColorUpdatesInput {
	enabled: boolean;
	desiredColor: string;
	settingsScope: SettingsScope;
	hasWorkspace: boolean;
	hasWorkspaceOverrides: boolean;
	globalColorCustomizations?: unknown;
	workspaceColorCustomizations?: unknown;
}

export function normalizeSettingsScope(value: unknown): SettingsScope {
	return value === 'workspace' ? 'workspace' : 'global';
}

export function formatMinimapColor(minimapColor: string, transparencyLevel: string): string {
	return `#${minimapColor}${transparencyLevel}`;
}

export function isPlainObject(value: unknown): value is ColorCustomizations {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function extractPlainColorCustomizations(source: unknown): ColorCustomizations {
	if (!isPlainObject(source)) {
		return {};
	}

	const result: ColorCustomizations = {};
	for (const [key, value] of Object.entries(source)) {
		if (key === 'get' || key === 'has' || key === 'inspect' || key === 'update' || typeof value === 'function') {
			continue;
		}
		result[key] = value;
	}
	return result;
}

export function hasWorkspaceSettingOverride(
	inspections: ReadonlyArray<ConfigurationInspectLike<unknown> | undefined>
): boolean {
	return inspections.some(
		entry => entry !== undefined && (entry.workspaceValue !== undefined || entry.workspaceFolderValue !== undefined)
	);
}

export function resolveTargetScope(options: {
	settingsScope: SettingsScope;
	hasWorkspace: boolean;
	hasWorkspaceOverrides: boolean;
}): SettingsScope {
	if (!options.hasWorkspace) {
		return 'global';
	}
	if (options.settingsScope === 'workspace' || options.hasWorkspaceOverrides) {
		return 'workspace';
	}
	return 'global';
}

export function computeApplyColorUpdate(
	currentScopeColors: unknown,
	desiredColor: string
): ColorUpdateDecision {
	const existing = extractPlainColorCustomizations(currentScopeColors);
	const alreadyApplied = MANAGED_COLOR_KEYS.every(key => existing[key] === desiredColor);
	if (alreadyApplied) {
		return { shouldUpdate: false };
	}

	const nextValue: ColorCustomizations = { ...existing };
	for (const key of MANAGED_COLOR_KEYS) {
		nextValue[key] = desiredColor;
	}
	return { shouldUpdate: true, nextValue };
}

export function computeRemoveColorUpdate(currentScopeColors: unknown): ColorUpdateDecision {
	const existing = extractPlainColorCustomizations(currentScopeColors);
	const hasAnyManagedKey = MANAGED_COLOR_KEYS.some(key => Object.prototype.hasOwnProperty.call(existing, key));
	if (!hasAnyManagedKey) {
		return { shouldUpdate: false };
	}

	const remaining: ColorCustomizations = {};
	for (const [key, value] of Object.entries(existing)) {
		if (key !== 'minimap.background' && key !== 'scrollbar.shadow') {
			remaining[key] = value;
		}
	}

	if (Object.keys(remaining).length === 0) {
		return { shouldUpdate: true, nextValue: undefined };
	}

	return { shouldUpdate: true, nextValue: remaining };
}

export function planColorCustomizationUpdates(input: PlanColorUpdatesInput): SettingsUpdateOperation[] {
	const target = resolveTargetScope({
		settingsScope: input.settingsScope,
		hasWorkspace: input.hasWorkspace,
		hasWorkspaceOverrides: input.hasWorkspaceOverrides
	});

	const operations: SettingsUpdateOperation[] = [];
	if (input.enabled) {
		if (target === 'workspace') {
			const decision = computeApplyColorUpdate(input.workspaceColorCustomizations, input.desiredColor);
			if (decision.shouldUpdate) {
				operations.push({ target: 'workspace', value: decision.nextValue });
			}
			return operations;
		}

		const globalDecision = computeApplyColorUpdate(input.globalColorCustomizations, input.desiredColor);
		if (globalDecision.shouldUpdate) {
			operations.push({ target: 'global', value: globalDecision.nextValue });
		}

		if (input.hasWorkspace) {
			const workspaceCleanup = computeRemoveColorUpdate(input.workspaceColorCustomizations);
			if (workspaceCleanup.shouldUpdate) {
				operations.push({ target: 'workspace', value: workspaceCleanup.nextValue });
			}
		}

		return operations;
	}

	if (target === 'workspace') {
		const workspaceDecision = computeRemoveColorUpdate(input.workspaceColorCustomizations);
		if (workspaceDecision.shouldUpdate) {
			operations.push({ target: 'workspace', value: workspaceDecision.nextValue });
		}
		return operations;
	}

	const globalDecision = computeRemoveColorUpdate(input.globalColorCustomizations);
	if (globalDecision.shouldUpdate) {
		operations.push({ target: 'global', value: globalDecision.nextValue });
	}

	if (input.hasWorkspace) {
		const workspaceDecision = computeRemoveColorUpdate(input.workspaceColorCustomizations);
		if (workspaceDecision.shouldUpdate) {
			operations.push({ target: 'workspace', value: workspaceDecision.nextValue });
		}
	}

	return operations;
}
