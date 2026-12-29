import * as assert from 'assert';
import * as sinon from 'sinon';
import Module = require('module');

interface MockInspectResult<T> {
	globalValue?: T;
	workspaceValue?: T;
	workspaceFolderValue?: T;
}

interface MockVscodeEnv {
	ConfigurationTarget: {
		Global: number;
		Workspace: number;
		WorkspaceFolder: number;
	};
	workspace: {
		workspaceFolders: Array<{ uri: string }> | undefined;
		workspaceFile: string | undefined;
		getConfiguration: sinon.SinonStub;
	};
	window: {
		showInformationMessage: sinon.SinonStub;
		showWarningMessage: sinon.SinonStub;
	};
	commands: {
		registerCommand: sinon.SinonStub;
		executeCommand: sinon.SinonStub;
	};
	rootUpdateStub: sinon.SinonStub;
	setConfigState: (state: {
		transparencyLevel?: string;
		minimapColor?: string;
		enableTransparentMinimap?: boolean;
		settingsScope?: string;
		minimapEnabled?: boolean;
		transparentInspect?: Record<string, MockInspectResult<unknown>>;
		colorInspect?: MockInspectResult<Record<string, unknown>>;
		workspaceFolders?: Array<{ uri: string }> | undefined;
		workspaceFile?: string | undefined;
	}) => void;
}

function createMockVscode(sandbox: sinon.SinonSandbox): MockVscodeEnv {
	const state = {
		transparencyLevel: '00',
		minimapColor: '000000',
		enableTransparentMinimap: true,
		settingsScope: 'global',
		minimapEnabled: true,
		transparentInspect: {} as Record<string, MockInspectResult<unknown>>,
		colorInspect: {} as MockInspectResult<Record<string, unknown>>,
		workspaceFolders: [{ uri: 'file:///workspace' }] as Array<{ uri: string }> | undefined,
		workspaceFile: undefined as string | undefined
	};

	const rootUpdateStub = sandbox.stub().resolves();

	const getConfiguration = sandbox.stub().callsFake((section?: string) => {
		if (section === 'TransparentMinimap') {
			return {
				get: (key: string) => {
					if (key === 'transparencyLevel') {
						return state.transparencyLevel;
					}
					if (key === 'minimapColor') {
						return state.minimapColor;
					}
					if (key === 'enableTransparentMinimap') {
						return state.enableTransparentMinimap;
					}
					if (key === 'settingsScope') {
						return state.settingsScope;
					}
					return undefined;
				},
				inspect: (key: string) => state.transparentInspect[key]
			};
		}

		if (section === 'editor.minimap.enabled') {
			return {
				get: () => state.minimapEnabled
			};
		}

		return {
			inspect: (key: string) => {
				if (key === 'workbench.colorCustomizations') {
					return state.colorInspect;
				}
				return undefined;
			},
			update: rootUpdateStub
		};
	});

	const env: MockVscodeEnv = {
		ConfigurationTarget: {
			Global: 1,
			Workspace: 2,
			WorkspaceFolder: 3
		},
		workspace: {
			get workspaceFolders() {
				return state.workspaceFolders;
			},
			set workspaceFolders(value) {
				state.workspaceFolders = value;
			},
			get workspaceFile() {
				return state.workspaceFile;
			},
			set workspaceFile(value) {
				state.workspaceFile = value;
			},
			getConfiguration
		},
		window: {
			showInformationMessage: sandbox.stub().resolves(undefined),
			showWarningMessage: sandbox.stub().resolves(undefined)
		},
		commands: {
			registerCommand: sandbox.stub().callsFake((_id: string, _cb: unknown) => ({ dispose: () => undefined })),
			executeCommand: sandbox.stub().resolves(undefined)
		},
		rootUpdateStub,
		setConfigState: (partial) => {
			if (partial.transparencyLevel !== undefined) {
				state.transparencyLevel = partial.transparencyLevel;
			}
			if (partial.minimapColor !== undefined) {
				state.minimapColor = partial.minimapColor;
			}
			if (partial.enableTransparentMinimap !== undefined) {
				state.enableTransparentMinimap = partial.enableTransparentMinimap;
			}
			if (partial.settingsScope !== undefined) {
				state.settingsScope = partial.settingsScope;
			}
			if (partial.minimapEnabled !== undefined) {
				state.minimapEnabled = partial.minimapEnabled;
			}
			if (partial.transparentInspect !== undefined) {
				state.transparentInspect = partial.transparentInspect;
			}
			if (partial.colorInspect !== undefined) {
				state.colorInspect = partial.colorInspect;
			}
			if ('workspaceFolders' in partial) {
				state.workspaceFolders = partial.workspaceFolders;
			}
			if ('workspaceFile' in partial) {
				state.workspaceFile = partial.workspaceFile;
			}
		}
	};

	return env;
}

type ModuleLoader = (request: string, parent: NodeModule | null, isMain: boolean) => unknown;

suite('Extension Integration Unit Test Suite (Mocked VS Code)', () => {
	let sandbox: sinon.SinonSandbox;
	let mockVscode: MockVscodeEnv;
	let originalLoad: ModuleLoader;
	let extensionModule: typeof import('../../extension');
	const extensionModulePath = require.resolve('../../extension');

	setup(() => {
		sandbox = sinon.createSandbox();
		mockVscode = createMockVscode(sandbox);
		const moduleAny = Module as unknown as {
			_load: ModuleLoader;
		};
		originalLoad = moduleAny._load;
		moduleAny._load = (request: string, parent: NodeModule | null, isMain: boolean) => {
			if (request === 'vscode') {
				return mockVscode;
			}
			return originalLoad.call(Module, request, parent, isMain);
		};
		delete require.cache[extensionModulePath];
		extensionModule = require(extensionModulePath);
	});

	teardown(() => {
		const moduleAny = Module as unknown as {
			_load: ModuleLoader;
		};
		moduleAny._load = originalLoad;
		delete require.cache[extensionModulePath];
		sandbox.restore();
	});

	test('activate registers all three commands and writes only to Global on first startup', async () => {
		const subscriptions: Array<{ dispose: () => void }> = [];
		await extensionModule.activate({ subscriptions } as unknown as import('vscode').ExtensionContext);

		assert.strictEqual(subscriptions.length, 3);
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.refreshSettings');
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.updateTransparency');
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.updateColor');

		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{ 'minimap.background': '#00000000', 'scrollbar.shadow': '#00000000' },
			mockVscode.ConfigurationTarget.Global
		);
	});

	test('refreshSettings performs zero writes when opening a new workspace and Global already matches', async () => {
		mockVscode.setConfigState({
			colorInspect: {
				globalValue: {
					'minimap.background': '#00000000',
					'scrollbar.shadow': '#00000000'
				},
				workspaceValue: undefined
			}
		});

		await extensionModule.refreshSettings(false);
		sinon.assert.notCalled(mockVscode.rootUpdateStub);
		sinon.assert.notCalled(mockVscode.window.showInformationMessage);
	});

	test('refreshSettings writes to Workspace only when settingsScope is explicitly set to workspace', async () => {
		mockVscode.setConfigState({
			settingsScope: 'workspace',
			minimapColor: '00FF00',
			transparencyLevel: '88',
			colorInspect: {
				globalValue: { 'editor.background': '#1e1e1e' },
				workspaceValue: { 'statusBar.background': '#333333' }
			}
		});

		await extensionModule.refreshSettings(true);
		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{
				'statusBar.background': '#333333',
				'minimap.background': '#00FF0088',
				'scrollbar.shadow': '#00FF0088'
			},
			mockVscode.ConfigurationTarget.Workspace
		);
		sinon.assert.calledOnceWithExactly(
			mockVscode.window.showInformationMessage,
			'Minimap appearance has been successfully refreshed'
		);
	});

	test('refreshSettings writes to Workspace when workspace-level TransparentMinimap override exists', async () => {
		mockVscode.setConfigState({
			settingsScope: 'global',
			minimapColor: 'FF0000',
			transparencyLevel: '66',
			transparentInspect: {
				minimapColor: { workspaceValue: 'FF0000' }
			},
			colorInspect: {
				globalValue: {
					'minimap.background': '#00000000',
					'scrollbar.shadow': '#00000000'
				},
				workspaceValue: undefined
			}
		});

		await extensionModule.refreshSettings(false);
		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{
				'minimap.background': '#FF000066',
				'scrollbar.shadow': '#FF000066'
			},
			mockVscode.ConfigurationTarget.Workspace
		);
	});

	test('refreshSettings falls back to Global when settingsScope is workspace but no workspace is open', async () => {
		mockVscode.setConfigState({
			settingsScope: 'workspace',
			workspaceFolders: undefined,
			workspaceFile: undefined,
			colorInspect: {}
		});

		await extensionModule.refreshSettings(false);
		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{
				'minimap.background': '#00000000',
				'scrollbar.shadow': '#00000000'
			},
			mockVscode.ConfigurationTarget.Global
		);
	});

	test('refreshSettings when disabled cleans Global without creating empty workspace settings.json', async () => {
		mockVscode.setConfigState({
			enableTransparentMinimap: false,
			colorInspect: {
				globalValue: {
					'editor.background': '#1e1e1e',
					'minimap.background': '#00000000',
					'scrollbar.shadow': '#00000000'
				},
				workspaceValue: undefined
			}
		});

		await extensionModule.refreshSettings(true);
		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{ 'editor.background': '#1e1e1e' },
			mockVscode.ConfigurationTarget.Global
		);
		sinon.assert.calledOnceWithExactly(
			mockVscode.window.showInformationMessage,
			'Minimap settings reverted to normal',
			'Enable Minimap Transparency'
		);
	});

	test('refreshSettings manual warns when custom color is used with 00 transparency', async () => {
		mockVscode.setConfigState({
			minimapColor: 'FF0000',
			transparencyLevel: '00',
			colorInspect: {
				globalValue: {
					'minimap.background': '#FF000000',
					'scrollbar.shadow': '#FF000000'
				}
			}
		});

		await extensionModule.refreshSettings(true);
		sinon.assert.notCalled(mockVscode.rootUpdateStub);
		sinon.assert.calledOnceWithExactly(
			mockVscode.window.showWarningMessage,
			`Minimap color has been requested, but transparency set to '00'. You must increase the opacity in order for the color to show`,
			'Fix This'
		);
	});

	test('manipulateMinimapTransparency defaults to Global and skips no-op deletes', async () => {
		mockVscode.setConfigState({
			colorInspect: {
				globalValue: { 'editor.background': '#1e1e1e' }
			}
		});

		await extensionModule.manipulateMinimapTransparency(extensionModule.ActionType.Delete, '');
		sinon.assert.notCalled(mockVscode.rootUpdateStub);

		await extensionModule.manipulateMinimapTransparency(extensionModule.ActionType.Update, '#12345678');
		sinon.assert.calledOnceWithExactly(
			mockVscode.rootUpdateStub,
			'workbench.colorCustomizations',
			{
				'editor.background': '#1e1e1e',
				'minimap.background': '#12345678',
				'scrollbar.shadow': '#12345678'
			},
			mockVscode.ConfigurationTarget.Global
		);
	});

	test('activate registers all commands before startup refresh and does not reject when startup update fails', async () => {
		const consoleErrorStub = sandbox.stub(console, 'error');
		mockVscode.rootUpdateStub.rejects(new Error('settings.json is read-only'));

		const subscriptions: Array<{ dispose: () => void }> = [];
		await extensionModule.activate({ subscriptions } as unknown as import('vscode').ExtensionContext);

		assert.strictEqual(subscriptions.length, 3);
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.refreshSettings');
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.updateTransparency');
		sinon.assert.calledWith(mockVscode.commands.registerCommand, 'TransparentMinimap.updateColor');
		sinon.assert.callOrder(
			mockVscode.commands.registerCommand,
			mockVscode.rootUpdateStub
		);
		sinon.assert.calledOnce(consoleErrorStub);
	});

	test('refreshSettings in global mode cleans stale legacy workspace keys after updating global', async () => {
		mockVscode.setConfigState({
			settingsScope: 'global',
			minimapColor: 'FF0000',
			transparencyLevel: '88',
			colorInspect: {
				globalValue: undefined,
				workspaceValue: {
					'statusBar.background': '#333333',
					'minimap.background': '#00000000',
					'scrollbar.shadow': '#00000000'
				}
			}
		});

		await extensionModule.refreshSettings(false);
		sinon.assert.calledTwice(mockVscode.rootUpdateStub);
		sinon.assert.calledWithExactly(
			mockVscode.rootUpdateStub.firstCall,
			'workbench.colorCustomizations',
			{
				'minimap.background': '#FF000088',
				'scrollbar.shadow': '#FF000088'
			},
			mockVscode.ConfigurationTarget.Global
		);
		sinon.assert.calledWithExactly(
			mockVscode.rootUpdateStub.secondCall,
			'workbench.colorCustomizations',
			{
				'statusBar.background': '#333333'
			},
			mockVscode.ConfigurationTarget.Workspace
		);
	});
});
