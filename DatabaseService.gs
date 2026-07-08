// DatabaseService.gs

const SHEET_ID = 'SHEET ID'; // TODO: 替換為你的 Sheet ID

const DB_SCHEMA = {
  'User_Profile': ['user_id', 'name', 'gender', 'birthday', 'height', 'target_weight', 'created_at'],
  'User_State': ['user_id', 'current_state', 'temp_data', 'updated_at'],
  'Health_Log': ['log_id', 'user_id', 'timestamp', 'record_type', 'systolic', 'diastolic', 'pulse', 'weight', 'meal_flag', 'body_position', 'measurement_arm', 'remark', 'image_url', 'ocr_confidence', 'verified', 'created_at'],
  'Clinic_Visits': ['visit_id', 'user_id', 'visit_date', 'doctor_notes'],
  'AI_Log': ['request_id', 'user_id', 'prompt', 'response', 'model', 'tokens', 'latency', 'status'],
  'Image_Log': ['image_id', 'user_id', 'timestamp', 'image_url', 'ocr_result', 'verified'],
  'Chart_Log': ['user_id', 'chart_type', 'generated_at', 'date_range'],
  'Sys_Webhook_Log': ['event_id', 'timestamp']
};

/**
 * 初始化所有資料表與標題欄 (僅執行一次)
 */
function initDatabase() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  for (const sheetName in DB_SCHEMA) {
    let sheet = ss.getSheetByName(sheetName);
    
    // 如果找不到該表，則自動建立
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      Logger.log('已建立表單: ' + sheetName);
    }
    
    // 寫入標題列 (第一列)
    const headers = DB_SCHEMA[sheetName];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    
    // 凍結第一列標題
    sheet.setFrozenRows(1);
  }
  
  Logger.log('資料庫初始化完成！');
}

/**
 * 記錄 Webhook Event ID，防止重複處理
 */
function logWebhookEvent(eventId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Sys_Webhook_Log');
  sheet.appendRow([eventId, new Date()]);
}

/**
 * 檢查是否為重複的 Event ID (LINE 逾時重試防護)
 */
function isDuplicateEvent(eventId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Sys_Webhook_Log');
  const data = sheet.getDataRange().getValues();
  // 從最後面往前找 50 筆即可，加快速度
  const limit = Math.max(1, data.length - 50);
  for (let i = data.length - 1; i >= limit; i--) {
    if (data[i][0] === eventId) return true;
  }
  return false;
}

/**
 * 取得使用者的當前狀態 (State Machine)
 */
function getUserState(userId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('User_State');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === userId) {
      return { state: data[i][1], temp_data: data[i][2] };
    }
  }
  return { state: 'IDLE', temp_data: '' }; // 若無紀錄，預設為 IDLE
}

/**
 * 更新使用者的當前狀態
 */
function updateUserState(userId, state, tempData = '') {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('User_State');
  const data = sheet.getDataRange().getValues();
  const timestamp = new Date();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === userId) {
      // 找到使用者，更新該列的 B, C, D 欄
      sheet.getRange(i + 1, 2, 1, 3).setValues([[state, tempData, timestamp]]);
      return;
    }
  }
  // 若未找到，則新增一列
  sheet.appendRow([userId, state, tempData, timestamp]);
}

// 1. 在原有的 DB_SCHEMA 中加上這一行：
// 'Sys_Error_Log': ['timestamp', 'error_message', 'stack_trace', 'event_data']

/**
 * 將錯誤訊息寫入 Google Sheet
 */
function logError(errorMessage, stackTrace, eventData = '') {
  try {
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Sys_Error_Log');
    if (!sheet) {
      // 如果還沒建表，自動補建
      const newSheet = SpreadsheetApp.openById(SHEET_ID).insertSheet('Sys_Error_Log');
      newSheet.getRange(1, 1, 1, 4).setValues([['timestamp', 'error_message', 'stack_trace', 'event_data']]);
      newSheet.setFrozenRows(1);
      newSheet.appendRow([new Date(), errorMessage, stackTrace, eventData]);
    } else {
      sheet.appendRow([new Date(), errorMessage, stackTrace, eventData]);
    }
  } catch (e) {
    // 避免寫入 Log 時又發生錯誤導致無窮迴圈
  }
}

/**
 * 將確認後的資料寫入 Health_Log
 */
function insertHealthLog(userId, recordType, dataMap) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const logId = 'LOG_' + new Date().getTime();
  const timestamp = new Date();
  
  // 依照設計的欄位順序寫入：
  // 'log_id', 'user_id', 'timestamp', 'record_type', 'systolic', 'diastolic', 'pulse', 'weight', 'meal_flag', 'body_position', 'measurement_arm', 'remark', 'image_url', 'ocr_confidence', 'verified', 'created_at'
  sheet.appendRow([
    logId, userId, timestamp, recordType,
    dataMap.systolic || '', dataMap.diastolic || '', dataMap.pulse || '', dataMap.weight || '',
    '', '', '', '', // meal_flag, body_position, measurement_arm, remark 保留空白供後續擴充
    dataMap.image_url || '', dataMap.confidence || '', 'YES', timestamp
  ]);
}

/**
 * 寫入回診日期
 */
function insertClinicVisit(userId, dateString) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Clinic_Visits');
  const visitId = 'VISIT_' + new Date().getTime();
  sheet.appendRow([visitId, userId, dateString, '']);
}

/**
 * 取得該使用者最後一次的回診日期
 */
function getLastVisitDate(userId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Clinic_Visits');
  const data = sheet.getDataRange().getValues();
  
  // 從最後一筆往回找，找到最近一次的日期
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === userId) {
      return new Date(data[i][2]);
    }
  }
  return null; // 如果從沒設定過，回傳 null
}

/**
 * 取得該使用者的最後兩次回診日期
 * 回傳: [最近一次日期, 前一次日期]。若無則陣列為空。
 */
function getLastTwoVisitDates(userId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Clinic_Visits');
  const data = sheet.getDataRange().getValues();
  let dates = [];
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === userId) {
      dates.push(new Date(data[i][2]));
      if (dates.length === 2) break; // 找到兩筆就停止
    }
  }
  return dates;
}
