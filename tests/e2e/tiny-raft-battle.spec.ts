import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { encodeRaftBuild } from '../../src/engine/buildCode.ts';
import { PRESETS } from '../../src/engine/presets.ts';

const SHOT_DIR = '/tmp/tiny-raft-battle-shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

function trackRuntimeErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return errors;
}

test('1. Menu live ocean battle and 8 Rival Rafts list', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  await page.goto('/');
  await expect(page.locator('#screen-menu')).toBeVisible();
  await expect(page.locator('.menu-title')).toHaveText('TINY RAFT BATTLE');

  // Wait briefly for live background ocean battle animation frames
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT_DIR}/menu.png` });

  await page.click('#btn-menu-play');
  await expect(page.locator('#screen-opponents')).toBeVisible();
  for (let stage = 1; stage <= 8; stage++) {
    await expect(page.locator(`#opp-card-${stage}`)).toBeVisible();
  }
  await page.screenshot({ path: `${SHOT_DIR}/opponents.png` });
  expect(errors).toEqual([]);
});

test('2. Workshop inspection, Erase, Cannon + Rail + Ram, Undo/Redo, and Share postcard', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  await page.goto('/');
  await page.click('#btn-menu-play');
  await page.click('#opp-card-1');
  await expect(page.locator('#screen-workshop')).toBeVisible();

  const canvas = page.locator('#workshop-canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  // Tap locked rival Cabin near top-center of enemy raft to inspect it
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.14);
  await expect(page.locator('#ws-inspector')).toBeVisible();
  await expect(page.locator('.locked-chip')).toHaveText('Rival Locked');

  const goldBefore = await page.locator('#ws-gold').textContent();

  // Select Erase tool and click player's center front Shield (col 2, row 0) to free 85g + test Undo/Redo
  await page.click('#tool-erase');
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await expect(page.locator('#ws-gold')).not.toHaveText(goldBefore || '');

  // Select Rail tool and click player rear rail edge near bottom-left
  await page.click('#tool-rail');
  await page.mouse.click(box.x + box.width * 0.34, box.y + box.height * 0.94);

  // Select Ram tool and move Ram to col 1
  await page.click('#tool-ram');
  await page.mouse.click(box.x + box.width * 0.34, box.y + box.height * 0.56);

  await page.screenshot({ path: `${SHOT_DIR}/workshop.png` });

  // Verify Undo & Redo buttons work
  await expect(page.locator('#ws-btn-undo')).toBeEnabled();
  await page.click('#ws-btn-undo');
  await expect(page.locator('#ws-btn-redo')).toBeEnabled();
  await page.click('#ws-btn-redo');

  // Open Share Postcard modal (must NOT show raw monospace readonly code input)
  await page.click('#ws-btn-share');
  await expect(page.locator('#share-view-card')).toBeVisible();
  await expect(page.locator('#share-btn-copy-card')).toBeVisible();
  await expect(page.locator('#share-btn-copy-link')).toBeVisible();
  await expect(page.locator('input[readonly]')).toHaveCount(0);
  await page.click('#share-btn-copy-card');
  await expect(page.locator('#share-copied-msg')).toContainText('copied');
  await page.screenshot({ path: `${SHOT_DIR}/share.png` });

  expect(errors).toEqual([]);
});

test('3. Deep-link TR1 challenger flow into portrait ocean battle and outcome', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  const code = encodeRaftBuild(PRESETS[2]);
  await page.goto(`/#c=${code}&n=Pirate%20King`);

  await expect(page.locator('#share-view-challenger')).toBeVisible();
  await expect(page.locator('#challenger-name')).toHaveText('Pirate King');

  await page.click('#challenger-btn-pick');
  await expect(page.locator('#share-view-pick')).toBeVisible();
  await page.click('#pick-raft-0');

  await expect(page.locator('#screen-battle')).toBeVisible();

  // Wait for battle clock to advance >= 1.2s so rafts approach/clash live
  await expect
    .poll(async () => {
      const txt = (await page.locator('#hud-clock').textContent()) || '0s';
      return parseFloat(txt);
    })
    .toBeGreaterThanOrEqual(1.2);

  await page.screenshot({ path: `${SHOT_DIR}/battle.png` });

  // Skip to result and verify Outcome overlay
  await page.click('#battle-btn-skip');
  await expect(page.locator('#battle-outcome')).toBeVisible();
  await expect(page.locator('#outcome-title')).toHaveText(/VICTORY!|DEFEAT!|DRAW!/);

  expect(errors).toEqual([]);
});

test('4. Single-play determinism regression: first win + mid-battle Mute never restarts battle', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  // Import a full 700g counter-raft (Admiral's Flagship) that beats Stage 1 Boarding Rush
  const code = encodeRaftBuild(PRESETS[7]);
  await page.goto(`/#c=${code}&n=Counter%20Raft`);
  await expect(page.locator('#share-view-challenger')).toBeVisible();
  await page.click('#challenger-btn-import');
  await expect(page.locator('#screen-workshop')).toBeVisible();
  await page.click('#ws-btn-fight');
  await expect(page.locator('#screen-battle')).toBeVisible();

  await expect
    .poll(async () => parseFloat((await page.locator('#hud-clock').textContent()) || '0'))
    .toBeGreaterThanOrEqual(0.6);

  const beforeMuteTime = parseFloat((await page.locator('#hud-clock').textContent()) || '0');
  await page.click('#battle-btn-mute');
  await page.waitForTimeout(350);
  const afterMuteTime = parseFloat((await page.locator('#hud-clock').textContent()) || '0');
  expect(afterMuteTime).toBeGreaterThanOrEqual(beforeMuteTime);

  // Skip to finish -> first-time Victory triggers onMarkBeaten; verify it stays on VICTORY without restarting!
  await page.click('#battle-btn-skip');
  await expect(page.locator('#outcome-title')).toHaveText('VICTORY!');
  await page.waitForTimeout(500);
  await expect(page.locator('#outcome-title')).toHaveText('VICTORY!');
  const finalClock = parseFloat((await page.locator('#hud-clock').textContent()) || '0');
  expect(finalClock).toBeGreaterThan(2.0);

  expect(errors).toEqual([]);
});

test('5. Dock multi-raft persistence: create, inline rename, reload, and delete', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  await page.goto('/');
  await page.click('#btn-menu-dock');
  await expect(page.locator('#modal-dock')).toBeVisible();

  await page.click('#dock-btn-new');
  const cards = page.locator('.dock-card');
  await expect(cards).toHaveCount(2);

  // Rename the newly created active raft to Kawaii Sloop
  await cards.nth(1).locator('.dock-btn-rename').click();
  await page.fill('#dock-rename-input', 'Kawaii Sloop');
  await page.click('#dock-rename-save');
  await expect(cards.nth(1)).toContainText('Kawaii Sloop');

  // Reload and confirm persistence
  await page.reload();
  await page.click('#btn-menu-dock');
  await expect(page.locator('#dock-list')).toContainText('Kawaii Sloop');

  // Delete Kawaii Sloop and confirm count returns to 1
  const kawaiiCard = page.locator('.dock-card', { hasText: 'Kawaii Sloop' });
  await kawaiiCard.locator('.dock-btn-delete').click();
  await expect(page.locator('.dock-card')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('6. Portrait 390x844 and Desktop 1280x800 layout fit with zero horizontal overflow', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 }
  ]) {
    await page.setViewportSize(vp);
    await page.goto('/');
    await expect(page.locator('#screen-menu')).toBeVisible();

    const checkNoOverflow = async () => {
      const overflow = await page.evaluate(() => ({
        docScrollW: document.documentElement.scrollWidth,
        winW: window.innerWidth
      }));
      expect(overflow.docScrollW).toBeLessThanOrEqual(overflow.winW + 1);
    };

    await checkNoOverflow();
    await page.click('#btn-menu-workshop');
    await expect(page.locator('#screen-workshop')).toBeVisible();
    await checkNoOverflow();

    // Verify fight button is inside viewport
    const fightBox = await page.locator('#ws-btn-fight').boundingBox();
    expect(fightBox).not.toBeNull();
    if (fightBox) {
      expect(fightBox.y + fightBox.height).toBeLessThanOrEqual(vp.height + 1);
      expect(fightBox.x + fightBox.width).toBeLessThanOrEqual(vp.width + 1);
    }
  }
  expect(errors).toEqual([]);
});

test('7. Language switcher covers all 6 locales, persists selection, and translates workshop descriptions', async ({ page }) => {
  const errors = trackRuntimeErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const checks: Array<{ code: string; expectedTitle: string; expectedFight: string }> = [
    { code: 'zh-TW', expectedTitle: '小小木筏大亂鬥', expectedFight: '出航開戰！' },
    { code: 'zh-CN', expectedTitle: '小小木筏大乱斗', expectedFight: '出航开战！' },
    { code: 'ja', expectedTitle: 'タイニーいかだバトル', expectedFight: '出航＆バトル！' },
    { code: 'ko', expectedTitle: '타이니 뗏목 배틀', expectedFight: '출항 & 전투!' },
    { code: 'de', expectedTitle: 'TINY RAFT BATTLE', expectedFight: 'AB & KÄMPFEN!' },
    { code: 'en', expectedTitle: 'TINY RAFT BATTLE', expectedFight: 'SAIL & FIGHT!' }
  ];

  for (const c of checks) {
    await page.click('#menu-btn-lang');
    await expect(page.locator('#lang-menu')).toBeVisible();
    await page.click(`#lang-opt-${c.code}`);
    await expect(page.locator('.menu-title')).toHaveText(c.expectedTitle);

    await page.click('#btn-menu-workshop');
    await expect(page.locator('#ws-btn-fight')).toHaveText(c.expectedFight);
    await page.click('#tool-shield');
    const shieldCoach = (await page.locator('#ws-coach .ws-coach-msg').textContent()) || '';
    expect(shieldCoach.length).toBeGreaterThan(5);
    expect(/\d/.test(shieldCoach)).toBe(false);
    await page.click('#ws-btn-menu');
  }

  // Verify persistence across reload
  await page.click('#menu-btn-lang');
  await page.click('#lang-opt-ja');
  await page.reload();
  await expect(page.locator('.menu-title')).toHaveText('タイニーいかだバトル');

  expect(errors).toEqual([]);
});

test('8. Defaults to system/browser language automatically when no manual override is saved', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'zh-TW' });
  const page = await context.newPage();
  const errors = trackRuntimeErrors(page);
  await page.goto('/');
  await expect(page.locator('.menu-title')).toHaveText('小小木筏大亂鬥');
  await expect(page.locator('#menu-btn-lang')).toContainText('繁中');
  expect(errors).toEqual([]);
  await context.close();
});
