// City actions act on the selected source occurrence. They do not add diagram nodes or edges.
export function mountCityActions(container, scene, node) {
  const actions = scene.actionsFor(node);
  if (!actions.length) return;
  const group = document.createElement('div');
  group.className = 'city-scene-actions';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Действия на карте');
  const output = document.createElement('output');
  output.setAttribute('aria-live','polite');
  for (const [action, label] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-btn';
    button.textContent = label;
    button.addEventListener('click', () => {
      output.textContent = scene.performAction(node, action) || '';
    });
    group.append(button);
  }
  group.append(output);
  container.append(group);
}
