# axis-api

JavaScript library that every Axis game embeds (`npm i github:gobelins-axis/axis-api`)
to read the arcade machine's buttons and joysticks. On the machine it receives IPC
from the Electron launcher through `window.__axis__.set_ipc_renderer`; on a laptop it
emulates inputs with the keyboard or a gamepad. See `../CLAUDE.md` for the whole
ecosystem.

## The one rule

**Dozens of shipped games embed old builds of this library and will never be rebuilt.**
Any change that alters what existing code receives, especially
`src/utils/normalizeJoystickSignal.js`, breaks them silently. Its constants
(`x` 18..840, `y` 36..867, `DIRECTION_Y = -1`) are now a wire format that the
launcher produces on purpose; they are not to be "fixed" to 0..1023. New features must
be additive.

An attempt to change those constants was pushed and then reverted in September 2026;
do not repeat it.

## Layout

- `src/Axis.js`: singleton exported as default; creates the managers and exposes `window.__axis__`.
- `src/managers/JoystickManager.js`, `src/modules/Joystick.js`: `joystick:move` (normalised -1..1 with deadzone 0.2) and `joystick:quickmove` (repeat events past 0.9 deflection).
- `src/managers/ButtonManager.js`, `src/modules/Button.js`: `keydown`/`keyup` on the singleton or per button (`getButton(key, id)`), keyboard and gamepad emulation.
- `src/managers/AlternativeControllerManager.js`, `src/modules/AlternativeController.js`: alternative controllers (extra USB boards, see `../CLAUDE.md`). Listens to the launcher's `alternative:connected|disconnected|message` IPC and syncs boards already connected at page load with `ipcRenderer.invoke('alternative:list')` (rejection = older launcher, ignored). Controllers are keyed by the **name** the board announces, so `Axis.getAlternativeController(name)` works before the board is plugged in and the instance survives replug; `slot` can change. `data` = the board's fields as strings, minus the launcher-added `controller`. Events on the controller (`connected`, `disconnected`, `message`), re-dispatched as `alternative:*` on the manager and the singleton.
- `src/modules/ExitOverlay.js`: Home shows the exit overlay; confirming sends `exit` IPC to the launcher.
- `build/bundle.js` is committed and is what consumers get; rebuild with `npm run build` and commit it together with the source. `npm run dev` serves the demo on port 3003 (`demo/`), which doubles as a joystick debugger.
