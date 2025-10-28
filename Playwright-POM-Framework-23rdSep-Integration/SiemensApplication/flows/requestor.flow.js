import fs from 'fs';
import path from 'path';
import { expect, test } from '@playwright/test';
import { loadAppConfig } from '../utils/app.js';
import { ENV } from '../utils/env.js';
import { getSheetMap, getSheetRows } from '../utils/excel.js';
import { LoginPage } from '../pages/login.page.js';
import { Header } from '../pages/header.page.js';
import { StartWorkflowChooserPage } from '../pages/start-workflow-chooser.page.js';
import { WorkDetailsPage } from '../pages/work-details.page.js';
import { StagesRolesPage } from '../pages/stages-roles.page.js';
import { NotificationsPage } from '../pages/notifications.page.js';
import { SummaryPage } from '../pages/summary.page.js';

const APP = loadAppConfig();

function SWValue(SW, key) {
  const v = String(SW[key] ?? '').trim();
  if (!v) throw new Error(`StartWorkflow["${key}"] is empty in Excel`);
  return v;
}

function readExcel() {
  const EXCEL_PATH = path.resolve(APP.excel.path);
  if (!fs.existsSync(EXCEL_PATH)) throw new Error(`Excel not found at ${EXCEL_PATH}`);
  const SW = getSheetMap(EXCEL_PATH, APP.excel.sheets.startWorkflow);
  const ASSIGNEES = getSheetRows(EXCEL_PATH, APP.excel.sheets.assignees);
  const APPROVALS = getSheetRows(EXCEL_PATH, APP.excel.sheets.approvals);
  return { SW, ASSIGNEES, APPROVALS };
}

export async function runWorkflow(page, which) {
  test.slow();
  const { SW, ASSIGNEES } = readExcel();

  // Login
  // const login = new LoginPage(page);
  // await login.goto();
  // await login.loginWithSiemensId(ENV.LOGIN_USER, ENV.LOGIN_PASS);



  await page.goto('https://siemens-dev1.pegacloud.com/prweb');
  await page.getByRole('textbox', { name: 'User name *' }).fill('Z003M3XH');
  await page.getByRole('textbox', { name: 'Password *' }).click();
  await page.getByRole('textbox', { name: 'Password *' }).click();
  await page.getByRole('textbox', { name: 'Password *' }).dblclick({
    modifiers: ['ControlOrMeta']
  });
  await page.getByRole('textbox', { name: 'Password *' }).fill('Siemens@123Siemens@123Siemens@123');
  await page.getByRole('button', { name: 'Log in' }).click();

  // --- Start Workflow ---
    await page.waitForTimeout(5000);

  // Header → Start Workflow
  const header = new Header(page);
  await page.waitForTimeout(5000); // keep your original stabilizer
  await header.refreshAndEnterStartWorkflow();

  // gadget1: pick case & workflow by testIds then click "Start Workflow"
  const chooser = new StartWorkflowChooserPage(page);
  await chooser.selectCaseAndWorkflow({
    flowClassId: SWValue(SW, 'flowClassId'),
    workflowId: SWValue(SW, 'workflowId')
  });

  // Work details
  const work = new WorkDetailsPage(page);
  await work.fillCore({
    itemIndex: SWValue(SW, 'itemIndex'),
    articleTitle: SWValue(SW, 'articleTitle'),
    specTarget: SWValue(SW, 'specTarget'),
    deviationDesc: SWValue(SW, 'deviationDesc'),
    partsChecked: SWValue(SW, 'partsChecked'),
    failureRate: SWValue(SW, 'failureRate')
  });

  if (which === 1) {
    await work.setCauseKnownYes({
      causeKnown: SWValue(SW, 'causeKnown'),
      correctiveDefined: SWValue(SW, 'correctiveDefined')
    });
  } else {
    await work.setCauseKnownNo({
      causeKnown2: SWValue(SW, 'causeKnown2'),
      correctiveDefined: SWValue(SW, 'correctiveDefined')
    }, String(ASSIGNEES[5]?.searchText || '').trim(), String(ASSIGNEES[5]?.displayText || '').trim());
  }

  await work.moreFields({
    quantity: SWValue(SW, 'quantity'),
    dateISO: SW['dateISO'],
    changeNumber: SWValue(SW, 'changeNumber'),
    superOrdinateArticleNo: SWValue(SW, 'superOrdinateArticleNo'),
    measures3D: SWValue(SW, 'measures3D'),
    affectedCustomer: SWValue(SW, 'affectedCustomer'),
    causingProcess: SWValue(SW, 'causingProcess'),
    reqSpecial: SWValue(SW, 'reqSpecial'),
    needChanges: SWValue(SW, 'needChanges'),
    deliveryImpact: SWValue(SW, 'deliveryImpact'),
    rootCauseAnalysis: which === 2 ? SWValue(SW, 'rootCauseAnalysis') : '',
    correctiveAction: SWValue(SW, 'correctiveAction')
  });

  await work.uploadAndNext({ uploadFilePath: SWValue(SW, 'uploadFilePath') });

  // Stages & Roles
  const stages = new StagesRolesPage(page, which);
  await stages.assignStage1({
    searchText: String(ASSIGNEES[0]?.searchText || '').trim(),
    displayText: String(ASSIGNEES[0]?.displayText || '').trim()
  });
  await stages.assignStage2(
    { searchText: String(ASSIGNEES[1]?.searchText || '').trim(), displayText: String(ASSIGNEES[1]?.displayText || '').trim() },
    { searchText: String(ASSIGNEES[2]?.searchText || '').trim(), displayText: String(ASSIGNEES[2]?.displayText || '').trim() }
  );
  // Extra approver (row 3) as per your original script
  // await stages.addExtraApprover({
  //   searchText: String(ASSIGNEES[3]?.searchText||'').trim(),
  //   displayText: String(ASSIGNEES[3]?.displayText||'').trim()
  // });
   if (which === 2) await stages.assertRootCauseStageVisible();
  await stages.next();
 

  // Notifications
  const notif = new NotificationsPage(page);

  await notif.addDirectoryUserByText(
    String(ASSIGNEES[3]?.searchText || '').trim(),
    String(ASSIGNEES[3]?.displayText || '').trim()
  );

  // Add raw email from column E (emailIfAny) at row index 4
  const email = String(ASSIGNEES[4]?.emailIfAny || '').trim();
  
  // 2) Add a raw email if present (row index 4, column "emailIfAny")
  await notif.addEmailIfPresent(email);


  await notif.next();

  // Summary
  const summary = new SummaryPage(page);
  const caseId = await summary.submitAndCaptureCaseId();
  return { caseId };
}
