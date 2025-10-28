import { test } from '@playwright/test';
import { loadAppConfig } from '../utils/app.js';
import { getSheetRows, getSheetMap } from '../utils/excel.js';
import path from 'path';
import fs from 'fs';
import { runWorkflow } from '../flows/requestor.flow';
import { runApprovals } from '../flows/approvals.flow.js';

const APP = loadAppConfig();

test('Workflow 1: Cause Known = Yes (submit request + approvals)', async ({ page }) => {
  const excelPath = path.resolve(APP.excel.path);
  if (!fs.existsSync(excelPath)) throw new Error('Excel not found: ' + excelPath);
  const APPROVALS = getSheetRows(excelPath, APP.excel.sheets.approvals);

  const { caseId } = await runWorkflow(page, 1);
 //const caseId = 'APW-529';
  await runApprovals(page, caseId, APPROVALS);
});
