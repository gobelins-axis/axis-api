// Modules
import AlternativeController from '../modules/AlternativeController';

// Utils
import EventDispatcher from '../utils/EventDispatcher';

/**
 * Bridges the launcher's alternative controllers to the game.
 *
 * IPC received from the launcher (axis-launcher-electron,
 * AlternativeControllerManager):
 *   alternative:connected     { slot, name, path }
 *   alternative:disconnected  { slot, name, path }
 *   alternative:message       { slot, name, data }
 *   alternative:list          invoke -> [{ slot, name, state, ... }]
 * IPC sent to the launcher:
 *   alternative:send          { slot, name, data }  written to that board as `type:command__<data>`
 *
 * Controllers are keyed by name, so `getController(name)` can be called
 * before the board is plugged in. Older launchers never send these messages:
 * controllers then simply stay disconnected (and ignore `alternative:send`).
 */
export default class AlternativeControllerManager extends EventDispatcher {
    constructor(options = {}) {
        super();

        // Setup
        this._ipcRenderer = null;
        this._controllers = new Map(); // name -> AlternativeController

        this._bindAll();
        this._setupIpcRendererEventListeners();
    }

    /**
     * Getters & Setters
     */
    get ipcRenderer() {
        return this._ipcRenderer;
    }

    set ipcRenderer(ipcRenderer) {
        this._ipcRenderer = ipcRenderer;
        this._setupIpcRendererEventListeners();
        this._syncConnectedControllers();
    }

    // Every controller known so far, connected or not.
    get controllers() {
        return Array.from(this._controllers.values());
    }

    get connectedControllers() {
        return this.controllers.filter((controller) => controller.isConnected);
    }

    /**
     * Public
     */
    // Same as getController(name).send(fields).
    send(name, fields = {}) {
        return this.getController(name).send(fields);
    }

    // Always returns an instance; it is created (disconnected) if the board has
    // not shown up yet.
    getController(name) {
        let controller = this._controllers.get(name);
        if (!controller) {
            controller = new AlternativeController({ name, sender: this._sendToLauncher });
            this._controllers.set(name, controller);
            this._addControllerEventListeners(controller);
        }
        return controller;
    }

    /**
     * Private
     */
    _bindAll() {
        this._sendToLauncher = this._sendToLauncher.bind(this);

        // Controller events, re-dispatched on the manager
        this._controllerConnectedHandler = this._controllerConnectedHandler.bind(this);
        this._controllerDisconnectedHandler = this._controllerDisconnectedHandler.bind(this);
        this._controllerMessageHandler = this._controllerMessageHandler.bind(this);

        // IPC handlers
        this._machineConnectedHandler = this._machineConnectedHandler.bind(this);
        this._machineDisconnectedHandler = this._machineDisconnectedHandler.bind(this);
        this._machineMessageHandler = this._machineMessageHandler.bind(this);
    }

    // Called by a controller with plain data. The slot picks the board on the
    // launcher side; the name guards against a slot reused by another board.
    _sendToLauncher(controller, data) {
        if (!this._ipcRenderer) return false;
        this._ipcRenderer.send('alternative:send', { slot: controller.slot, name: controller.name, data });
        return true;
    }

    _setupIpcRendererEventListeners() {
        if (!this._ipcRenderer) return;
        this._ipcRenderer.on('alternative:connected', this._machineConnectedHandler);
        this._ipcRenderer.on('alternative:disconnected', this._machineDisconnectedHandler);
        this._ipcRenderer.on('alternative:message', this._machineMessageHandler);
    }

    _addControllerEventListeners(controller) {
        controller.addEventListener('connected', this._controllerConnectedHandler);
        controller.addEventListener('disconnected', this._controllerDisconnectedHandler);
        controller.addEventListener('message', this._controllerMessageHandler);
    }

    // Boards connected before the page loaded never sent `connected` to it.
    _syncConnectedControllers() {
        if (!this._ipcRenderer || typeof this._ipcRenderer.invoke !== 'function') return;

        this._ipcRenderer.invoke('alternative:list').then(
            (list) => {
                if (!Array.isArray(list)) return;
                list.forEach((item) => {
                    if (item.state === 'connected' && item.name) this.getController(item.name).connectHandler(item.slot);
                });
            },
            // Launcher without alternative controller support: nothing to sync.
            () => {},
        );
    }

    /**
     * Handlers
     */
    _machineConnectedHandler(event, { name, slot } = {}) {
        if (!name) return;
        this.getController(name).connectHandler(slot);
    }

    _machineDisconnectedHandler(event, { name, slot } = {}) {
        const controller = this._controllers.get(name);
        // Ignore a stale disconnect for a slot the controller no longer uses.
        if (!controller || controller.slot !== slot) return;
        controller.disconnectHandler();
    }

    _machineMessageHandler(event, { name, slot, data } = {}) {
        if (!name) return;
        const controller = this.getController(name);

        // A message can beat the `alternative:list` answer on page load.
        if (!controller.isConnected || controller.slot !== slot) controller.connectHandler(slot);

        // `controller` duplicates the name the launcher adds; keep the board's fields only.
        const { controller: _, ...fields } = data || {};
        controller.messageHandler(fields);
    }

    _controllerConnectedHandler(e) {
        this.dispatchEvent('alternative:connected', e);
    }

    _controllerDisconnectedHandler(e) {
        this.dispatchEvent('alternative:disconnected', e);
    }

    _controllerMessageHandler(e) {
        this.dispatchEvent('alternative:message', e);
    }
}
