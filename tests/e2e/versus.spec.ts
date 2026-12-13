import { expect, test } from '@playwright/test';
import { encodeRaftBuild } from '../../src/engine/buildCode.ts';
import { DEFAULT_PLAYER_RAFT, PRESETS } from '../../src/engine/presets.ts';
import { RaftSimulation } from '../../src/engine/simulation.ts';

test('friend duel keeps the chosen raft for sharing, editing, and rematch comparison', async ({ page }) => {
  await page.goto('/');
  await page.click('#btn-menu-dock');
  await page.click('#dock-btn-new');

  // Challenge a friend's raft and pick the first (non-active) saved raft
  await page.goto('/?duel=1#c=' + encodeRaftBuild(PRESETS[2]) + '&n=Rival');
  await page.click('#challenger-btn-pick');
  await page.click('#pick-raft-0');
  await page.click('#battle-btn-skip');

  const expected = new RaftSimulation(DEFAULT_PLAYER_RAFT, PRESETS[2]).runToCompletion();
  const stats = page.locator('.duel-stats');
  await expect(stats.locator('td')).toHaveText(
    [...expected.cabinHp, ...expected.overboardCount, ...expected.aliveSoldiers].map(String)
  );

  // Share and Edit should operate on the chosen 310g raft
  await page.click('#outcome-btn-share');
  await expect(page.locator('.postcard-meta')).toContainText('310g');
  await page.click('#share-btn-close');

  await page.click('#outcome-btn-edit');
  await expect(page.locator('#ws-btn-opponent')).toContainText('Rival');
  await expect(page.locator('#ws-gold strong')).toHaveText('390g');

  // Erase center front Shield (90g) and rematch to compare against previous Cabin HP
  await page.click('#tool-erase');
  const box = await page.locator('#workshop-canvas').boundingBox();
  if (!box) throw new Error('Missing workshop canvas');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.62);
  await expect(page.locator('#ws-gold strong')).toHaveText('480g');

  await page.click('#ws-btn-fight');
  await page.click('#battle-btn-skip');
  await expect(stats.locator('.previous-hp td')).toHaveText(expected.cabinHp.map(String));

  // Replay should preserve the previous-HP comparison
  await page.click('#outcome-btn-replay');
  await page.click('#battle-btn-skip');
  await expect(stats.locator('.previous-hp td')).toHaveText(expected.cabinHp.map(String));

  // Switching to a different rival clears the previous-HP comparison
  await page.click('#outcome-btn-list');
  await page.click('#opp-card-1');
  await page.click('#ws-btn-fight');
  await page.click('#battle-btn-skip');
  await expect(stats).toBeVisible();
  await expect(stats.locator('.previous-hp')).toHaveCount(0);
});
