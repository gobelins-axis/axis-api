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
 *
 * The other way, `send(fields)` writes `type:command__<fields>` to the board
 * (through the launcher, IPC `alternative:send`), e.g.
 * `send({ message: 'hello world' })` -> `type:command__message:hello world`.
 */
export default class AlternativeController extends EventDispatcher {
    constructor(options = {}) {
        super();

        // Props
        this._name = options.name;
        // Set by the manager: (controller, data) => boolean, hands data to the launcher.
        this._sender = options.sender || null;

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
     */
    // Sends `fields` to the board as one `type:command__key:value...` line.
    // Values must be strings, finite numbers or booleans; keys and values
    // cannot contain line breaks or `__`, keys cannot contain `:` (the
    // launcher drops such fields). Dispatches `send` { name, slot, data }
    // whenever the controller is connected, so an emulated board can listen on
    // a computer. Returns true when the command was handed to the launcher.
    send(fields = {}) {
        if (!this._isConnected) return false;

        const data = normalizeFields(fields);
        this.dispatchEvent('send', { name: this._name, slot: this._slot, data });
        return this._sender ? this._sender(this, data) : false;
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

// Plain object of strings: IPC needs cloneable data, and the line format only
// carries strings anyway. Unsupported values are dropped with a warning.
function normalizeFields(fields) {
    const data = {};
    Object.keys(fields || {}).forEach((key) => {
        const value = fields[key];
        if (typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
            data[key] = String(value);
        } else {
            console.warn(`[axis-api] AlternativeController.send: field "${key}" dropped (strings, finite numbers or booleans only)`);
        }
    });
    return data;
}
