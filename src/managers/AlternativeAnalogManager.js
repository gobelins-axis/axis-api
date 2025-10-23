// Utils
import EventDispatcher from '../utils/EventDispatcher';

// Modules
import AlternativeAnalog from '../modules/AlternativeAnalog';

export default class AlternativeAnalogManager extends EventDispatcher {
    constructor(options = {}) {
        super();

        // Setup
        this._ipcRenderer = null;

        this._alternativeAnalog1 = this._createAlternativeAnalog(1);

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
    }

    /**
     * Private
     */
    _createAlternativeAnalog(id) {
        return new AlternativeAnalog({ id });
    }

    _bindAll() {
        // Event handlers
        this._alternativeMoveHandler = this._alternativeMoveHandler.bind(this);
    }

    _setupIpcRendererEventListeners() {
        if (!this._ipcRenderer) return;
        this._ipcRenderer.on('alternative:move', this._alternativeMoveHandler);
    }

    /**
     * Handlers
     */
    _alternativeMoveHandler(event, data) {
        if (data.id === 1) this._alternativeAnalog1.moveHandler(data.position);
    }
}
