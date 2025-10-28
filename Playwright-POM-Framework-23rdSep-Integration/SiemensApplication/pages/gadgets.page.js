import { loadAppConfig } from '../utils/app.js';
const APP = loadAppConfig();

export class Gadgets {
  /** @param {import('@playwright/test').Page} page */
  constructor(page){ this.page = page; }
  frames(){
    return {
      gadget0: this.page.frameLocator('iframe[name="PegaGadget0Ifr"]'),
      gadget1: this.page.frameLocator('iframe[name="PegaGadget1Ifr"]'),
      gadget2: this.page.frameLocator('iframe[name="PegaGadget2Ifr"]'),
    };
  }
  async maybeReload(){
    const banner = this.page.getByTestId(APP.ui.reloadBannerTid);
    if (await banner.isVisible().catch(()=>false)){
      await banner.click();
      await this.page.waitForTimeout(300);
    }
  }
  async ensureFreshGadget1(){
    await this.maybeReload();
    return this.page.frameLocator('iframe[name="PegaGadget1Ifr"]');
  }
}
