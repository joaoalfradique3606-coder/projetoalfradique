import { InputState } from './types';

export function createInputHandler() {
  const keys: Record<string, boolean> = {};
  let jumpWasPressed = false;
  let shootWasPressed = false;
  let coffeeWasPressed = false;

  // External trigger for coffee (from UI button)
  let coffeeButtonTriggered = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'z', 'x', 'Shift'].includes(e.key)) {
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

  const getInput = (): InputState => {
    const left = !!(keys['ArrowLeft'] || keys['a'] || keys['A']);
    const right = !!(keys['ArrowRight'] || keys['d'] || keys['D']);
    const jump = !!(keys[' '] || keys['z'] || keys['Z'] || keys['ArrowUp'] || keys['w'] || keys['W']);
    const run = !!(keys['x'] || keys['X']);
    const shoot = !!(keys['Shift']);
    const coffee = !!(keys['s'] || keys['S']) || coffeeButtonTriggered;

    const jumpPressed = jump && !jumpWasPressed;
    jumpWasPressed = jump;

    const shootPressed = shoot && !shootWasPressed;
    shootWasPressed = shoot;

    const coffeePressed = coffee && !coffeeWasPressed;
    coffeeWasPressed = coffee;

    // Reset button trigger after consuming
    if (coffeeButtonTriggered) coffeeButtonTriggered = false;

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

  return { getInput, attach, detach, triggerCoffee };
}
