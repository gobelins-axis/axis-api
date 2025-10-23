// Utils
import EventDispatcher from '../utils/EventDispatcher';

export default class AlternativeAnalog extends EventDispatcher {
    constructor(options = {}) {
        super();

        // Props
        this._id = options.id;

        // Setup
        this._ipcRenderer = null;
        this._position = 0;

        this._bindAll();
    }

    /**
     * Getters & Setters
     */
    get id() {
        return this._id;
    }

    get ipcRenderer() {
        return this._ipcRenderer;
    }

    set ipcRenderer(ipcRenderer) {
        this._ipcRenderer = ipcRenderer;
    }

    get position() {
        return this._position;
    }

    /**
     * Public
     */
    moveHandler(e, options = {}) {
        this.dispatchEvent('alternative:move', { id: this._id, position: this._position });
    }

    /**
     * Private
     */
    _bindAll() {

    }
}
