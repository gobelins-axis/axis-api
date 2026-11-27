// Utils
import EventDispatcher from '../utils/EventDispatcher';

/**
 * One alternative controller: an extra board plugged into the machine while
 * it runs (Uno, Nano, ESP32, Teensy...), identified by the name it announces
 * to the launcher (`type:ready__controller:<name>`).
 *
 * The instance outlives the physical connection: it can exist before the
 * board is plugged in and survives unplug / replug, so a game registers its
 * listeners once. `slot` is assigned by the launcher (3, 4, ...) and may
 * change between connections.
 *
 * Message fields are free-form: whatever the board sends after
 * `type:alternative__` arrives as an object of strings, e.g.
 * `type:alternative__key:fire__state:keydown` -> `{ key: 'fire', state: 'keydown' }`.
 */
export default class AlternativeController extends EventDispatcher {
    constructor(options = {}) {
        super();

        // Props
        this._name = options.name;

        // Setup
        this._slot = null;
        this._isConnected = false;
        this._data = {};
    }

    /**
     * Getters & Setters
     */
    get name() {
        return this._name;
    }

    get slot() {
        return this._slot;
    }

    get isConnected() {
        return this._isConnected;
    }

    // Fields of the last message received.
    get data() {
        return this._data;
    }

    /**
     * Public
     * Called by the manager; also usable to emulate a controller on a computer.
     */
    connectHandler(slot = null) {
        const changed = !this._isConnected || this._slot !== slot;
        this._slot = slot;
        this._isConnected = true;
        if (changed) this.dispatchEvent('connected', { name: this._name, slot: this._slot });
    }

    disconnectHandler() {
        if (!this._isConnected) return;
        this._isConnected = false;
        this.dispatchEvent('disconnected', { name: this._name, slot: this._slot });
    }

    messageHandler(data = {}) {
        this._data = data;
        this.dispatchEvent('message', { name: this._name, slot: this._slot, data });
    }
}
