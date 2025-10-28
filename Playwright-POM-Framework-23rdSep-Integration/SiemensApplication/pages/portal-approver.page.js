import { loadAppConfig } from '../utils/app.js';
import { expect } from '@playwright/test';



const APP = loadAppConfig();

export class ApproverPortal {
  constructor(page) { this.page = page; }
  async login(username, password) {

  // optional: make session clean before navigating
    await this.page.context().clearCookies();
    await this.page.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); });

    await this.page.goto(APP.urls.portalRoot, { waitUntil: 'domcontentloaded' });

   // If already logged in, click the stable Logout button
    const logoutBtn = this.page.getByTestId('202203110911550900696'); // "Log off"
    if (await logoutBtn.isVisible().catch(() => false)) {
      await logoutBtn.click();
      // wait until the login form comes back
      await expect(this.page.getByRole('textbox', { name: /^User\s*name(?:\s*\*)?$/i }))
        .toBeVisible({ timeout: 20000 });
    }


       // Now ensure the login form is visible
    const userInput = this.page.getByRole('textbox', { name: /User name \*/i });
    await expect(userInput).toBeVisible({ timeout: 20000 });

    await userInput.fill(username);



    //extra code added above
    //await this.page.goto(APP.urls.portalRoot);
    //await this.page.getByRole('textbox', { name: 'User name *' }).fill(username);
    await this.page.getByRole('textbox', { name: 'Password *' }).fill(password);
    await this.page.getByRole('button', { name: 'Log in' }).click();
     // Postcondition: landed in portal (logout visible again)
    await expect(this.page.getByTestId('202203110911550900696')).toBeVisible({ timeout: 30000 });
    
  }
  frames() {
    return {
      gadget0: this.page.frameLocator('iframe[name="PegaGadget0Ifr"]'),
      gadget1: this.page.frameLocator('iframe[name="PegaGadget1Ifr"]'),
      gadget2: this.page.frameLocator('iframe[name="PegaGadget2Ifr"]'),
    };
  }


async openCaseFromWorklist(caseId) {
    const { gadget0, gadget1 } = this.frames();

  // 1) Worklist present
  const worklist = gadget0.getByRole('table', { name: /^Worklist$/ });
  await expect(worklist).toBeVisible({ timeout: 30_000 });

  // 2) Open ONLY the ID column’s filter
  const idHeader = worklist.getByRole('columnheader', { name: /^ID$/ });
  const idFilterLink = idHeader.getByRole('link', { name: 'Click to filter' });
  await expect(idFilterLink).toHaveCount(1);     // strict-mode safe
  await idFilterLink.first().click();

  // 3) Get the filter input (dialog OR inline)
  const dialog = gadget0.getByRole('dialog').first();
  const dialogVisible = await dialog.isVisible().catch(() => false);
  const input = dialogVisible
    ? dialog.getByRole('textbox').first()
    : idHeader.locator('input[type="text"], [role="textbox"]').first();

  await expect(input).toBeEditable({ timeout: 15_000 });
  await input.fill(caseId);

  // 4) Apply filter and, in parallel, wait for the case link to appear
  const okBtn = gadget0.getByRole('button', { name: /^(OK|Apply|Submit)$/i }).first();
  const apply = (await okBtn.isVisible().catch(() => false))
    ? okBtn.click()
    : input.press('Enter');

  const caseLink = gadget0.getByRole('link', { name: caseId }).first();
  await Promise.all([
    apply,
    expect(caseLink).toBeVisible({ timeout: 20_000 }),
  ]);

  // 5) Open the case
  await caseLink.click();

  // 6) Prove details loaded in gadget1 (next steps rely on this)
  const editBtn = gadget1.getByRole('button', { name: 'Edit Fields' });
  await expect(editBtn).toBeVisible({ timeout: 30_000 });
}



  //async approveWith(fields) {

  async approveWith(fields, { logoutAfter = false } = {}) {
    const { gadget1 } = this.frames();

    // Open edit mode and wait until at least one editable control is enabled
    const editBtn = gadget1.getByRole('button', { name: 'Edit Fields' });
    await expect(editBtn).toBeVisible({ timeout: 30000 });
    await editBtn.click();

    // ---- Stage 1 (Risk Assessment Stage 1) ----
    if (fields.stage1) {
      // Fill the 3 selects
      await gadget1
        .locator('select[name="$PInitialFormTemp$pTaskPriorityRatingsPageList$l3$pTask_ImpactProductPlant"]')
        .selectOption({ label: fields.stage1.impact });
      await gadget1
        .locator('select[name="$PInitialFormTemp$pTaskPriorityRatingsPageList$l3$pTask_PredictionOfOccurrence"]')
        .selectOption({ label: fields.stage1.prediction });
      await gadget1
        .locator('select[name="$PInitialFormTemp$pTaskPriorityRatingsPageList$l3$pTask_DiscoveryAbility"]')
        .selectOption({ label: fields.stage1.discovery });

      // Text fields
      if (fields.stage1.optionalDescription) {
        await gadget1.locator('#bcf73433').fill(fields.stage1.optionalDescription);
      }
      if (fields.stage1.remarks) {
        await gadget1
          .locator('input[name="$PInitialFormTemp$pTaskPriorityRatingsPageList$l3$pTask_Remarks"]')
          .fill(fields.stage1.remarks);
      }

      // Release recommendation (enabled Production row)
      const releaseSelect = gadget1
        .locator('table')
        .locator('tr:has-text("Production")')
        .locator('select[name*="ReleaseRecommendation"]:enabled')
        .first();
      await expect(releaseSelect).toBeEnabled({ timeout: 30000 });
      await releaseSelect.selectOption({ label: fields.stage1.releaseRecommendation });

      // Submit and wait for the next actionable UI (Comment box OR Approve button)
      const submitBtn = gadget1.getByRole('button', { name: 'Submit' });
      await expect(submitBtn).toBeVisible({ timeout: 30000 });
      submitBtn.click();

      // Provide comments by Approver
      await gadget1.getByTestId('20151221093021020184414').fill(fields.comment);

      await gadget1.getByTestId('2015090805444404955925').click();
      await gadget1.getByTestId('201801251600250687413552').click();

      // Logout for approver 1
      //await this.page.getByTestId('202203110911550900696').click();
      //return; // stop here for stage1 calls
    }

    // ---- Stage 2 (Risk Assessment Stage 2) ----
    if (fields.stage2) {
      await gadget1
        .locator('select[name="$PInitialFormTemp$pImpactProductPlant"]')
        .selectOption({ label: fields.stage2.impact });
      await gadget1
        .locator('select[name="$PInitialFormTemp$pPredictionOfOccurrence"]')
        .selectOption({ label: fields.stage2.prediction });
      await gadget1
        .locator('select[name="$PInitialFormTemp$pDiscoveryAbility"]')
        .selectOption({ label: fields.stage2.discovery });

      await gadget1
        .getByLabel('Define action priority by AP-')
        .selectOption({ label: fields.stage2.actionPriority });
      await gadget1
        .getByLabel('Is customer approval required?')
        .selectOption({ label: fields.stage2.approvalRequired });

      await gadget1
        .locator('select[name="$PInitialFormTemp$pReleaseRecommendation"]')
        .selectOption({ label: fields.stage2.releaseRecommendation });

      // Submit and wait for the next actionable UI (Comment box OR Approve button)
      const submitBtn = gadget1.getByRole('button', { name: 'Submit' });
      await expect(submitBtn).toBeVisible({ timeout: 30000 });
      submitBtn.click();

      // Provide comments by Approver
      await gadget1.getByTestId('20151221093021020184414').fill(fields.comment);

      await gadget1.getByTestId('2015090805444404955925').click();
      await gadget1.getByTestId('201801251600250687413552').click();

      // Logout for approver 2
      //await this.page.getByTestId('202203110911550900696').click();
      //return; // stop here for stage1 calls
    }

    // Single decision point
    if (logoutAfter) {
      await this.page.getByTestId('202203110911550900696').click(); // or this.logout()
    }
  }

  async auditAndClose() {
    const { gadget2 } = this.frames();
    await gadget2.getByText('Overview').click();
    await gadget2.locator('[data-test-id="202105050818560080933_header"]').getByText('Case details').click();
    await gadget2.getByText('Audit').click();
    await this.page.getByTestId('202203110911550900696').click();
  }

}
