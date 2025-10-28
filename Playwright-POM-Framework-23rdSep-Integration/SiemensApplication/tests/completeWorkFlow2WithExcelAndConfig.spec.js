import { test } from '@playwright/test';
import { loadAppConfig } from '../utils/app.js';
import { getSheetRows } from '../utils/excel.js';
import path from 'path';
import fs from 'fs';
import { runWorkflow } from '../flows/requestor.flow.js';
import { runApprovals } from '../flows/approvals.flow.js';
import { Gadgets } from '../pages/gadgets.page.js';
import { StagesRolesPage } from '../pages/stages-roles.page.js';
import { NotificationsPage } from '../pages/notifications.page.js';


const APP = loadAppConfig();

test('Workflow 2: Cause Known = No (submit request + approvals)', async ({ page }) => {
  const excelPath = path.resolve(APP.excel.path);
  if (!fs.existsSync(excelPath)) throw new Error('Excel not found: ' + excelPath);
  const APPROVALS = getSheetRows(excelPath, APP.excel.sheets.approvals);

  const { caseId } = await runWorkflow(page, 2);
  await runApprovals(page, caseId, APPROVALS);
});
