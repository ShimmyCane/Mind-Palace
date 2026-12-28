/* Version log: newest first. Shown in the ⚙️ drawer on both pages. Edit this list when the version changes. */
(function () {
  'use strict';
  var MP = window.MP = window.MP || {};
  MP.VERSION_LOG = [
    { version: '0.8.0', date: '2026-12-28', changes: [
      'The mind map is drawn as a map. Rearrange a draft of it: drag a topic onto another, or tap it to move, rename, add or remove.',
      'Adding a whole map makes a world from each first branch, side by side, with the next level as its rooms.'] },
    { version: '0.7.0', date: '2026-12-28', changes: [
      'Worlds fold: only the one little-me is in is drawn in full. The others are dim, with their name and how many memories are inside. Walk in, or tap the name, to open one.'] },
    { version: '0.6.0', date: '2026-12-28', changes: [
      'Mind map reader in ⚙️: your palace as a mind map, or any XMind file, with branches that open and close.',
      'Save your palace as an .xmind file. Add a branch of a file to your palace, links included; Undo takes it out.',
      'The settings drawer is in panels that open and close.'] },
    { version: '0.5.1', date: '2026-12-28', changes: [
      'The splat view is clear close up: walking to a memory shows the thing, the room and little-me instead of a blur.',
      'On arrival the view turns so little-me does not stand in front of the thing.',
      'The links to the topic sites on the Math Mansion map page work again.'] },
    { version: '0.5.0', date: '2026-12-28', changes: [
      'The Math Mansion is a world in your palace, over a bridge, with a room for each strand and a memory for each topic. A palace already on the device is offered it once, and Undo takes it away.',
      'Sign in with the family login to keep a second copy of your own palace in the family database and walk through the others (needs the database tables to be set up first).'] },
    { version: '0.4.0', date: '2026-12-21', changes: [
      'Import connections (Build): a mind map written as text (an outline, or A -> B lines) goes into a new world or an existing room, as one undo step.',
      'Version log in the settings drawer.',
      'The earlier site is kept in Archive/V1.'] },
    { version: '0.3.1', date: '2026-11-18', changes: [
      'Fog radius doubled. Lantern glow in little-me\'s hand. Fireflies circling each island.'] },
    { version: '0.3.0', date: '2026-11-17', changes: [
      'The splat view is the default page (index.html); the Build page is build.html.',
      'Fog of war: beyond little-me\'s sight the palace fades to black (setting: on/off and how far).',
      'More life: trees (round, pine, blossom), a windmill, three birds, a balloon, a walker and a gear, the moving ones on loops.'] }
  ];
  function render() {
    var box = document.getElementById('versionLog'); if (!box) return;
    box.textContent = '';
    MP.VERSION_LOG.forEach(function (entry) {
      var h = document.createElement('h4'); h.textContent = 'Version ' + entry.version + ' · ' + entry.date;
      var ul = document.createElement('ul');
      entry.changes.forEach(function (c) { var li = document.createElement('li'); li.textContent = c; ul.appendChild(li); });
      box.appendChild(h); box.appendChild(ul);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
