// pages/stages-roles.page.js
import { expect, test } from '@playwright/test';
import { Gadgets } from './gadgets.page.js';

export class StagesRolesPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {1|2} which  Flow number (you already pass this from your test)
   */
  constructor(page, which) {
    this.page = page;
    this.which = which;
    this.g = new Gadgets(page);

    // Map of row ids for each flow
    this.map = {
      1: {
        // Flow 1 (from your working snippet)
        row1: '201909111935010721260-R1-L1R1',
        row2_l1: '201909111935010721260-R2-L1R1',
        row2_l2: '201909111935010721260-R2-L1R2',
        openDir: '20151130155332032025152', // directory button inside row
        next: '20150908171228012736690', // "Next" button
      },
      2: {
        // Flow 2 (from your working snippet)
        row1: '201909111935010721260-R2-L1R1',
        row2_l1: '201909111935010721260-R3-L1R1',
        row2_l2: '201909111935010721260-R3-L1R2',
        openDir: '20151130155332032025152',
        next: '20150908171228012736690',
      }
    };
  }

  // Always use gadget1 (per your current working code)
  _gadget() {
    return this.g.frames().gadget1;
  }

  // Assign into a single row
  async _assignRow(rowTestId, assignee) {
    const g = this._gadget();
    const row = g.getByTestId(rowTestId);
    await expect(row, `Row ${rowTestId} should be visible`).toBeVisible();

    // Open directory → open search → type → click result
    await row.getByTestId(this.map[this.which].openDir).click();
    await row.locator('i').nth(1).click();
    await g.getByRole('textbox', { name: 'Lastname, Firstname,' }).fill(assignee.searchText);
    await g.getByText(assignee.displayText).click();
  }

  // Public API used by your test
  async assignStage1(assignee) {
    await this._assignRow(this.map[this.which].row1, assignee);
  }

  async assignStage2(assigneeL1, assigneeL2) {
    await this._assignRow(this.map[this.which].row2_l1, assigneeL1);
    await this._assignRow(this.map[this.which].row2_l2, assigneeL2);
  }

  async assertRootCauseStageVisible() {
    if (this.which !== 2) return; // Only applies to Flow 2
    const g = this._gadget();
    const stageHeader = g.getByRole('heading', { name: 'Root cause analyze', exact: true });
    const stageBlock = g.locator('[data-test-id="201810251843350638136498"]');
    await expect(stageHeader).toBeVisible();
    await expect(stageBlock).toBeVisible();
    await test.info().attach('Root cause analyze Stage appears', {
      body: await stageBlock.screenshot(),
      contentType: 'image/png'
    });
    // bring it to the center and outline briefly
    await stageBlock.scrollIntoViewIfNeeded();
    await stageBlock.evaluate(el => { el.style.outline = '3px solid #FFD400'; });
    await this.page.waitForTimeout(600);   // brief pause for demo
    await stageBlock.evaluate(el => { el.style.outline = ''; });


  }

  async next() {
    const g = this._gadget();
    await g.getByTestId(this.map[this.which].next).click();
  }
}
