import { expect } from '@playwright/test';
import { Gadgets } from './gadgets.page.js';

export class StartWorkflowChooserPage {
  constructor(page){ this.page = page; this.g = new Gadgets(page); }

  // Excel: flowClassId = option@value, workflowId = option label
  async selectCaseAndWorkflow({ flowClassId, workflowId }) {
    const g1 = await this.g.ensureFreshGadget1();

    await expect(g1.getByRole('heading', { name: 'Select Workflow' }))
  .toBeVisible({ timeout: 20000 });

    const caseType = g1.getByRole('combobox', { name: /^Case type\*/ });
    await caseType.selectOption({ value: flowClassId });     // <-- value from Excel

    const workflow = g1.getByRole('combobox', { name: /^Workflow\*/ });
    await workflow.selectOption({ label: workflowId });       // <-- label from Excel

    await g1.getByRole('button', { name: 'Start Workflow' }).click();

    // IMPORTANT: wait for next screen before continuing
       // After clicking Start Workflow, wait for a unique field in the Work Details form
    const details = this.page.frameLocator('iframe[name="PegaGadget1Ifr"]');

    // Safer to wait for the actual first field you will fill next
    await expect(details.getByLabel('Item No. / Index')).toBeVisible();

  }
}
