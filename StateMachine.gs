// StateMachine.gs
function handleTextMessage(userId, text, replyToken) {
  const userState = getUserState(userId);
  const currentState = userState.state;
  
  // 1. 處理全域指令
  if (text === "重置") {
    updateUserState(userId, 'IDLE');
    replyToLine(replyToken, "🔄 狀態已重置為一般模式。");
    return;
  } 
  if (text === "血壓測試") {
    updateUserState(userId, 'WAIT_BP_IMAGE');
    replyToLine(replyToken, "⚙️ 請上傳血壓計照片。");
    return;
  }
  // 【新增這一段圖表觸發邏輯】
  if (text === "血壓趨勢") {
    const chartUrl = getTrendChartUrl(userId, 90);
    
    if (chartUrl) {
      replyImageToLine(replyToken, chartUrl, "📊 這是您最近 90 天的血壓紀錄：");
    } else {
      replyToLine(replyToken, "⚠️ 目前找不到近 90 天的血壓資料喔！請先新增幾筆紀錄。");
    }
    
    // 寫入圖表使用日誌
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Chart_Log');
    sheet.appendRow([userId, 'TrendChart_30Days', new Date(), '90']);
    return;
  }
   if (text === "血壓分析") {
    const chartUrl = getScatterChartUrl(userId, 365); 
    
    if (chartUrl) {
      // ⚠️ 加上「(新版測試)」字眼
      replyImageToLine(replyToken, chartUrl, "📊 (新版測試) 這是您過去一年的血壓落點分析：\n(綠色為正常區間，黃色為警戒，紅色為異常)");
    } else {
      replyToLine(replyToken, "⚠️ 目前找不到足夠的血壓資料喔！");
    }
    
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Chart_Log');
    sheet.appendRow([userId, 'ScatterChart_365Days', new Date(), '365']);
    return;
  }

  if (text === "看診報告") {
    // 取得報告 (Gemini 1.5 Flash 速度極快，可以直接等它回傳，不用擔心 LINE 逾時)
    const reportText = generateVisitReport(userId, 30);
    replyToLine(replyToken, reportText);
    return;
  }

  if (text === "紀錄回診") {
    updateUserState(userId, 'WAIT_VISIT_DATE');
    replyToLine(replyToken, "請輸入您上一次的回診日期\n(格式：YYYY-MM-DD，例如：2026-07-01)：");
    return;
  }

  if (text === "回診對比") {
    const chartUrl = getBoxPlotUrl(userId);
    
    if (chartUrl) {
      replyImageToLine(replyToken, chartUrl, "📊 這是您回診前後的血壓分佈比較：\n(盒鬚圖能看出極端值與中位數，方便醫師評估用藥成效)");
    } else {
      replyToLine(replyToken, "⚠️ 找不到足夠的資料喔！請確認已經有設定「📝 紀錄回診」，且該區間內有血壓資料。");
    }
    
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Chart_Log');
    sheet.appendRow([userId, 'BoxPlot_VisitCompare', new Date(), '']);
    return;
  }

  // 1. 處理全域指令 (加入這兩段)
  if (text === "體重測試") {
    updateUserState(userId, 'WAIT_WEIGHT_IMAGE');
    replyToLine(replyToken, "⚖️ 請上傳體重計照片。");
    return;
  }

  if (text === "體重趨勢") {
    const chartUrl = getWeightChartUrl(userId, 90);
    
    if (chartUrl) {
      replyImageToLine(replyToken, chartUrl, "📉 這是您最近 90 天的體重變化趨勢：");
    } else {
      replyToLine(replyToken, "⚠️ 找不到近期的體重資料喔！請先測試上傳體重計照片。");
    }
    
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Chart_Log');
    sheet.appendRow([userId, 'WeightChart_30Days', new Date(), '30']);
    return;
  }

  // 1. 處理全域指令 (加入這段)
  if (text === "⚙️ 更多設定") {
    sendMoreOptionsMenu(replyToken);
    return;
  }



  // 2. 處理「等待數值確認」狀態
  if (currentState === 'WAIT_CORRECTION') {
    if (text === "✅ 正確寫入") {
      const ocrData = JSON.parse(userState.temp_data);
      insertHealthLog(userId, ocrData.record_type, ocrData);
      updateUserState(userId, 'IDLE');
      replyToLine(replyToken, "💾 資料已成功寫入健康紀錄表！");
      return;
    } 
    else if (text === "✏️ 修改數值") {
      const ocrData = JSON.parse(userState.temp_data);
      if (ocrData.record_type === 'weight') {
        updateUserState(userId, 'WAIT_MANUAL_WEIGHT', userState.temp_data);
        replyToLine(replyToken, "請直接輸入正確的體重數值 (例如：75.5)：");
      } else {
        updateUserState(userId, 'WAIT_MANUAL_BP', userState.temp_data);
        replyToLine(replyToken, "請直接輸入正確的數值 (格式：收縮壓 舒張壓 心率，例如：120 80 70)：");
      }
      return;
    }
  }

  // 處理「等待輸入回診日期」狀態
  if (currentState === 'WAIT_VISIT_DATE') {
    // 簡單的正則表達式驗證日期格式
    if (text.match(/^\d{4}-\d{2}-\d{2}$/)) {
      insertClinicVisit(userId, text);
      updateUserState(userId, 'IDLE');
      replyToLine(replyToken, `✅ 已成功記錄回診日：${text}\n未來的「看診報告」將自動以此日期作為起點進行計算！`);
    } else {
      replyToLine(replyToken, "⚠️ 日期格式錯誤，請重新輸入 (例如：2026-07-01)：");
    }
    return;
  }

  // 處理「等待手動修改體重」狀態
  if (currentState === 'WAIT_MANUAL_WEIGHT') {
    const weightVal = parseFloat(text);
    if (!isNaN(weightVal)) {
       const dataMap = { weight: weightVal, confidence: 'MANUAL' };
       insertHealthLog(userId, 'weight', dataMap);
       updateUserState(userId, 'IDLE');
       replyToLine(replyToken, `💾 手動修改完成，體重 ${weightVal} kg 已寫入資料庫！`);
    } else {
       replyToLine(replyToken, "⚠️ 格式錯誤。請輸入數字，例如：75.5");
    }
    return;
  }


  // 3. 處理「等待手動修改數值」狀態
  if (currentState === 'WAIT_MANUAL_BP') {
    // 簡單切割字串 (支援空格或逗號分隔)
    const parts = text.split(/[\s,]+/);
    if (parts.length >= 3) {
       const dataMap = {
         systolic: parts[0], diastolic: parts[1], pulse: parts[2], confidence: 'MANUAL'
       };
       insertHealthLog(userId, 'blood_pressure', dataMap);
       updateUserState(userId, 'IDLE');
       replyToLine(replyToken, "💾 手動修改完成，已寫入資料庫！");
    } else {
       replyToLine(replyToken, "⚠️ 格式錯誤。請輸入三個數字以空格隔開，例如：120 80 70");
    }
    return;
  }

  // 4. 預設回應
  replyToLine(replyToken, "收到：「" + text + "」\n(目前狀態：" + currentState + ")");
}