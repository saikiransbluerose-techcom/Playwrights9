import { expect } from '@playwright/test';
import { Gadgets } from './gadgets.page.js';

export class SummaryPage {
  constructor(page){ this.page = page; this.g = new Gadgets(page); }

  async submitAndCaptureCaseId(){
    const { gadget1 } = this.g.frames();
    const submit = gadget1.getByRole('button', { name: 'Submit workflow' });
    await expect(submit).toBeVisible({ timeout: 15000 });   // wait for the real button
    await submit.click();

    const caseIdSpan = gadget1.getByTestId('20141009112850013217103');
    await expect(caseIdSpan).toBeVisible();
    const raw = (await caseIdSpan.textContent() || '').trim();
    const match = raw.match(/\(([^)]+)\)/);
    const caseId = match ? match[1] : raw.replace(/[()]/g, '');
    await expect(caseIdSpan).toHaveText(/\(APW-\d+\)/);
    console.log ('Case ID of Submitted Request',caseId);
    return caseId;
  }
}
