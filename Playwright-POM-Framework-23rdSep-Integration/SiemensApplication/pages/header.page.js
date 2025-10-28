import { loadAppConfig } from '../utils/app.js';
const APP = loadAppConfig();

export class Header {
  constructor(page){ this.page = page; }
  async refreshTop(){
    // const id = APP.ui.refreshTestId;
    // const sel = `[data-test-id="${id}"]`;
    // await this.page.waitForSelector(sel, { timeout: 30_000 });
    // await this.page.locator(sel).click();

   
    await this.page.locator('[data-test-id="202107280807300617678"]').click();
    await this.page.getByRole('button', { name: /Toggle Left Navigation/i })
      .waitFor({ state: 'visible', timeout: 20_000 });
  }
  async openStartWorkflowFromMenu(){
    await this.page.getByRole('button', { name: /Toggle Left Navigation/i }).click();
    await this.page.getByRole('menuitem', { name: /New/i }).click();
    await this.page.getByRole('menuitem', { name: /Start Workflow/i }).click();
  }
  async refreshAndEnterStartWorkflow(){
    await this.refreshTop();
    await this.openStartWorkflowFromMenu();
  }
}
