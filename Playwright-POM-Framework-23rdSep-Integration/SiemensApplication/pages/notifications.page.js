// pages/notifications.page.js
import { expect } from '@playwright/test';
import { Gadgets } from './gadgets.page.js';

export class NotificationsPage {
  constructor(page){ this.page = page; this.g = new Gadgets(page); }

  /**
   * Handle inline refresh banner ("Reload this page...")
   */
  async refreshInline() {
    const banner = this.page.getByTestId('202108040831080324727'); // reload banner
    if (await banner.isVisible().catch(() => false)) {
      await banner.click();
      await this.page.waitForTimeout(300); // tiny debounce
    }

    //await this.page.getByTestId('202108040831080324727').click();
    const { gadget1 } = this.g.frames();
    // wait for Add user link as signal that gadget is ready
    await gadget1.getByRole('link', { name: 'Add user', exact: true })
                .waitFor({ state: 'visible', timeout: 30_000 });
  }

  async addDirectoryUserByText(searchText, displayText){
    await this.refreshInline(); // <-- ensure iframe is live

    const { gadget1 } = this.g.frames();
    await gadget1.getByRole('link', { name: 'Add user', exact: true }).click();
    await gadget1.getByRole('textbox', { name: 'Lastname, Firstname,' }).fill(searchText);
    await gadget1.getByText(displayText).click();
  }

  async addEmailIfPresent(emailIfAny) {
    await this.refreshInline();

    const { gadget1 } = this.g.frames();
    const toggle = gadget1.getByTestId('201609080744500837333');
    await expect(toggle).toBeVisible({ timeout: 30_000 });

    try {
      await toggle.check({ timeout: 10_000 });
    } catch {
      await toggle.click();
    }

    // handle possible second refresh
    await this.refreshInline();

    const emailInput = gadget1.getByTestId('20160908075844034240762');
    await emailInput.waitFor({ state: 'attached', timeout: 30_000 });
    await emailInput.fill(emailIfAny);
  }

  async next() {
    const { gadget1 } = this.g.frames();
    const invalid = gadget1.getByText('Enter a valid email address', { exact: true });
    if (await invalid.isVisible().catch(() => false)) {
      await gadget1.getByRole('link', { name: 'Delete' }).last().click().catch(() => {});
    }

    const nextBtn = gadget1.getByRole('button', { name: 'Next' });
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();
  }
}
