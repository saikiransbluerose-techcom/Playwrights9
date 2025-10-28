import path from 'path';
import { expect } from '@playwright/test';

import fs from 'fs';
import { loadAppConfig } from '../utils/app.js';
import { ENV } from '../utils/env.js';
import { getSheetRows } from '../utils/excel.js';
import { ApproverPortal } from '../pages/portal-approver.page.js';

const APP = loadAppConfig();

function readAssignees() {
  const EXCEL_PATH = path.resolve(APP.excel.path);
  if (!fs.existsSync(EXCEL_PATH)) throw new Error(`Excel not found at ${EXCEL_PATH}`);
  return getSheetRows(EXCEL_PATH, APP.excel.sheets.assignees);
}

function approverPassword(index, row) {
  if (ENV[`APPROVER_${index}_PASS`]) return ENV[`APPROVER_${index}_PASS`];
  if ((row?.password || '').toString().trim()) return row.password.toString().trim();
  if (ENV.APPROVER_DEFAULT_PASS) return ENV.APPROVER_DEFAULT_PASS;
  throw new Error(`No password available for approver ${index}`);
}

export async function runApprovals(page, caseId, approvalsSheetRows) {
  const assignees = readAssignees();
  const portal = new ApproverPortal(page);

  // Approver 1 (row 0)
  await portal.login(assignees[0].searchText, approverPassword(0, assignees[0]));
  await portal.openCaseFromWorklist(caseId);
  await portal.approveWith({
    stage1: {
      impact: approvalsSheetRows[0]['Impact Product/Plant'],
      prediction: approvalsSheetRows[0]['Prediction Of Occurrence'],
      discovery: approvalsSheetRows[0]['Discovery Ability'],
      optionalDescription: approvalsSheetRows[0]['optionalDescription'],
      releaseRecommendation: approvalsSheetRows[0]['releaseRecommendation'],
      remarks: approvalsSheetRows[0]['remarks'],
    },
    // Use your actual column name. If it’s “Approval Note” reuse that:
    comment: approvalsSheetRows[0]['Comment'] ?? approvalsSheetRows[0]['Approval Note']
  }, { logoutAfter: true }); // ✅ logout here

  //await this.page.getByTestId('202203110911550900696').click();


  // Approver 2 (row 1)
  await portal.login(assignees[1].searchText, approverPassword(1, assignees[1]));
  await portal.openCaseFromWorklist(caseId);
  await portal.approveWith({
    stage2: {
      impact: approvalsSheetRows[1]['Impact Product/Plant'],
      prediction: approvalsSheetRows[1]['Prediction Of Occurrence'],
      discovery: approvalsSheetRows[1]['Discovery Ability'],
      actionPriority: approvalsSheetRows[1]['actionPriority'],
      approvalRequired: approvalsSheetRows[1]['approvalRequired'],
      releaseRecommendation: approvalsSheetRows[1]['releaseRecommendation'],
    },

    // Use your actual column name. If it’s “Approval Note” reuse that:
    comment: approvalsSheetRows[1]['Comment'] ?? approvalsSheetRows[1]['Approval Note']
  }, { logoutAfter: true }); // ✅ logout here

//  await this.page.getByTestId('202203110911550900696').click();
  //await portal.auditAndClose();

  // Approver 3 (row 2)
  await portal.login(assignees[2].searchText, approverPassword(2, assignees[2]));
  await portal.openCaseFromWorklist(caseId);
  await portal.approveWith({
    stage2: {
      impact: approvalsSheetRows[2]['Impact Product/Plant'],
      prediction: approvalsSheetRows[2]['Prediction Of Occurrence'],
      discovery: approvalsSheetRows[2]['Discovery Ability'],
      actionPriority: approvalsSheetRows[2]['actionPriority'],
      approvalRequired: approvalsSheetRows[2]['approvalRequired'],
      releaseRecommendation: approvalsSheetRows[2]['releaseRecommendation'],
    },
    // Use your actual column name. If it’s “Approval Note” reuse that:
    comment: approvalsSheetRows[2]['Comment'] ?? approvalsSheetRows[2]['Approval Note']
  },{ logoutAfter: false });
  
  await portal.auditAndClose();
}
