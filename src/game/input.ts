import { InputState } from './types';

export function createInputHandler() {
  const keys: Record<string, boolean> = {};
  // Touch keys from mobile controls
  const touchKeys: Record<string, boolean> = {};
  let jumpWasPressed = false;
  let shootWasPressed = false;
  let coffeeWasPressed = false;
  let jumpButtonTriggered = false;
  let movementSuppressedUntilRelease = false;

  // External trigger for coffee (from UI button)
  let coffeeButtonTriggered = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'z', 'x', 'p', 'P', 'Shift'].includes(e.key)) {
      e.preventDefault();
    }
    keys[e.key] = true;
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.key] = false;
  };

  const triggerCoffee = () => {
    coffeeButtonTriggered = true;
  };

  const triggerJump = () => {
    jumpButtonTriggered = true;
  };

  const setTouchKey = (key: string, pressed: boolean) => {
    touchKeys[key] = pressed;
  };

  const clearTouchKeys = () => {
    for (const k of Object.keys(touchKeys)) touchKeys[k] = false;
  };


  const suppressMovementUntilRelease = () => {
    movementSuppressedUntilRelease = true;
    clearTouchKeys();
  };

  const getInput = (): InputState => {
    const left = !!(keys['ArrowLeft'] || keys['a'] || keys['A'] || touchKeys['left']);
    const right = !!(keys['ArrowRight'] || keys['d'] || keys['D'] || touchKeys['right']);
    const jump = !!(keys[' '] || keys['z'] || keys['Z'] || keys['ArrowUp'] || keys['w'] || keys['W'] || touchKeys['jump']);
    let run = !!(keys['x'] || keys['X'] || touchKeys['run']);
    if (movementSuppressedUntilRelease) {
      const anyMovementHeld = left || right || jump || run;
      if (anyMovementHeld) {
        return { left: false, right: false, jump: false, run: false, shoot, shootPressed: false, jumpPressed: false, coffeePressed: false };
      }
      movementSuppressedUntilRelease = false;
    }
    const shoot = !!(keys['p'] || keys['P'] || keys['s'] || keys['S'] || touchKeys['shoot']);
    const coffee = !!(keys['s'] || keys['S']) || coffeeButtonTriggered;

    const jumpPressed = (jump && !jumpWasPressed) || jumpButtonTriggered;
    jumpWasPressed = jump;

    const shootPressed = shoot && !shootWasPressed;
    shootWasPressed = shoot;

    const coffeePressed = coffee && !coffeeWasPressed;
    coffeeWasPressed = coffee;

    // Reset button trigger after consuming
    if (coffeeButtonTriggered) coffeeButtonTriggered = false;
    jumpButtonTriggered = false;

    return { left, right, jump, run, shoot, shootPressed, jumpPressed, coffeePressed };
  };

  const attach = () => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  };

  const detach = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };

  return { getInput, attach, detach, triggerCoffee, triggerJump, setTouchKey, clearTouchKeys, suppressMovementUntilRelease };
}
