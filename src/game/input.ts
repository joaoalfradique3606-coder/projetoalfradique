import { InputState } from './types';

export function createInputHandler() {
  const keys: Record<string, boolean> = {};
  let jumpWasPressed = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'z', 'x', 'Shift'].includes(e.key)) {
      e.preventDefault();
    }
    keys[e.key] = true;
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.key] = false;
  };

  const getInput = (): InputState => {
    const left = !!(keys['ArrowLeft'] || keys['a'] || keys['A']);
    const right = !!(keys['ArrowRight'] || keys['d'] || keys['D']);
    const jump = !!(keys[' '] || keys['z'] || keys['Z'] || keys['ArrowUp'] || keys['w'] || keys['W']);
    const run = !!(keys['Shift'] || keys['x'] || keys['X']);

    const jumpPressed = jump && !jumpWasPressed;
    jumpWasPressed = jump;

    return { left, right, jump, run, jumpPressed };
  };

  const attach = () => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  };

  const detach = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };

  return { getInput, attach, detach };
}
