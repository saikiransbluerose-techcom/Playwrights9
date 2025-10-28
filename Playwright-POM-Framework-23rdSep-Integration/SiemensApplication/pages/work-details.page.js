import { expect } from '@playwright/test';
import { Gadgets } from './gadgets.page.js';
import path from 'node:path';

function toCalendarBtnLabel(value) {
  let d = null;
  if (value instanceof Date) d = value;
  else if (typeof value === 'number') {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    d = new Date(epoch.getTime() + value * 86400000);
  } else if (typeof value === 'string' && value.trim()) {
    const ts = Date.parse(value);
    if (!Number.isNaN(ts)) d = new Date(ts);
  }
  if (!d || Number.isNaN(d.getTime())) throw new Error(`Could not parse date: ${value}`);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = d.getDate();
  return `${month} ${day},`;
}

export class WorkDetailsPage {
  constructor(page) {
    this.page = page;
    this.g = new Gadgets(page);
  }

  async fillCore(sw) {
    const { gadget1 } = this.g.frames();

    const itemNo = gadget1.getByRole('combobox', { name: 'Item No. / Index' });
    await itemNo.scrollIntoViewIfNeeded();
    await expect(itemNo).toBeVisible({ timeout: 20000 });
    await expect(itemNo).toBeEditable({ timeout: 20000 });

    await itemNo.click();
    await itemNo.fill(String(sw.itemIndex));
    await itemNo.press('Enter');
    await itemNo.press('Tab');

    await gadget1.getByLabel('Article title').fill(sw.articleTitle);
    await gadget1.getByLabel('Article title').press('Tab');

    await gadget1.getByLabel('Specification / Target state').fill(sw.specTarget);
    await gadget1.getByLabel('Specification / Target state').press('Tab');

    await gadget1.getByLabel('Description of the deviation').fill(sw.deviationDesc);
    await gadget1.getByLabel('Description of the deviation').press('Tab');

    await gadget1.getByLabel('Number of parts checked').fill(sw.partsChecked);
    await gadget1.getByLabel('Number of parts checked').press('Tab');

    await gadget1.getByLabel('Failure rate').fill(sw.failureRate);
  }

  async setCauseKnownYes(sw) {
    const { gadget1 } = this.g.frames();
    await gadget1.getByLabel('Is the cause known?').selectOption(sw.causeKnown);
    await gadget1.getByLabel('Corrective action defined?').selectOption(sw.correctiveDefined);
  }

  async setCauseKnownNo(sw, assigneeSearchText, assigneeDisplay) {
    const { gadget1 } = this.g.frames();
    await gadget1.getByLabel('Is the cause known?').selectOption(sw.causeKnown2);
    await gadget1.getByRole('textbox', { name: 'Lastname, Firstname,' }).fill(assigneeSearchText);
    await gadget1.getByText(assigneeDisplay).click();
    await gadget1.getByLabel('Corrective action defined?').selectOption(sw.correctiveDefined);
  }

  async moreFields(sw) {
    const { gadget1 } = this.g.frames();

    await gadget1.getByLabel('Quantity').fill(sw.quantity);
    await gadget1.getByLabel('Quantity').press('Tab');

    // ---- Date field ----
    const dateField = gadget1.getByRole('textbox', { name: 'Date' });
    await expect(dateField).toBeVisible();
    const dateGroup = dateField.locator('xpath=ancestor::*[@role="group"][1]');
    await dateGroup.getByRole('button').click(); // calendar button
    await gadget1.getByRole('button', { name: toCalendarBtnLabel(sw.dateISO) }).click();

    // ---- Change number ----
    await gadget1.getByLabel('Change number').fill(sw.changeNumber);

    await this.page.keyboard.press('Escape');
    await expect(gadget1.getByText(/Superordinate Art\. Numbers/i)).toBeVisible();

    const addItem = gadget1.locator('a[data-test-id="20160721092326035219972"]');
    await addItem.click();

    const editor = gadget1.locator('[data-test-id="2016072109335505834280"]').last();
    await expect(editor).toBeVisible();
    await editor.click();
    await editor.fill(sw.superOrdinateArticleNo);
    await editor.press('Tab');
    await expect(editor).toHaveValue(sw.superOrdinateArticleNo);

      //await gadget1.getByLabel('3D - Corrective measures').fill(sw.measures3D);
    await gadget1.getByLabel('Corrective measures').fill(sw.measures3D);
    await gadget1.getByLabel('Affected customer and / or').fill(sw.affectedCustomer);
      //await gadget1.getByLabel('Causing process').selectOption(sw.causingProcess);
    await gadget1.getByLabel('Causing process', { exact: true }).selectOption(sw.causingProcess);
    await gadget1.getByLabel('Requirements for special').selectOption(sw.reqSpecial);
    await gadget1.getByLabel('Is there a need for changes').selectOption(sw.needChanges);
    await gadget1.getByLabel('Does the delivery to the').selectOption(sw.deliveryImpact);

    if (sw.rootCauseAnalysis) {
      await gadget1.getByLabel('Root cause analysis').fill(sw.rootCauseAnalysis);
    }

    await gadget1.getByRole('textbox', { name: 'Corrective action' }).fill(sw.correctiveAction);

    await this.page.keyboard.press('Escape');
  }

  // ✅ Upload File from test-data folder
  async uploadAndNext(sw) {
    if (!sw.uploadFilePath) throw new Error('uploadFilePath missing');

    // Resolve relative to repo test-data folder
    const uploadPath = path.resolve(
      'SiemensApplication',
      'test-data',
      sw.uploadFilePath // Excel should give: Dummy1.pdf
    );

    console.log('Uploading file:', uploadPath);

    await this.page.keyboard.press('Escape');

    const { gadget1: g1 } = this.g.frames();
    await g1.locator('body').evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    await g1.locator('a[data-test-id="2015111614330806168211"]').first().click();

    const dialog = g1.getByRole('dialog', { name: /attach file\(s\)/i });
    await expect(dialog).toBeVisible();

    const fileInput = dialog.locator('input[type="file"][name="$PpyAttachmentPage$ppxAttachName"]');
    await expect(fileInput).toBeAttached();

    await fileInput.setInputFiles(uploadPath);

    await dialog.getByRole('button', { name: /^Attach$/ }).click();
    await expect(dialog).toBeHidden();

    const { gadget1: g2 } = this.g.frames();
    await g2.locator('body').evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const nextBtn = g2.getByRole('button', { name: /^(Next|Submit)$/ });
    await expect(nextBtn).toBeVisible({ timeout: 30000 });
    await expect(nextBtn).toBeEnabled({ timeout: 30000 });

    await nextBtn.click();
  }
}
