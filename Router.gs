// Router.gs
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput("OK");
    }

    const eventData = JSON.parse(e.postData.contents);
    const events = eventData.events;

    if (events && events.length > 0) {
      events.forEach(function(event) {
        
        const eventId = event.webhookEventId;
        if (isDuplicateEvent(eventId)) {
          return;
        }
        logWebhookEvent(eventId);

        const userId = event.source.userId;
        const replyToken = event.replyToken;
        
        if (event.type === 'message') {
          if (event.message.type === 'text') {
            handleTextMessage(userId, event.message.text, replyToken);
          } else if (event.message.type === 'image') {
            const messageId = event.message.id;
            
            // 判斷當前狀態是要測血壓還是體重 (預設為血壓)
            const userState = getUserState(userId);
            const expectedType = userState.state === 'WAIT_WEIGHT_IMAGE' ? 'weight' : 'blood_pressure';
            
            try {
              const imageBlob = getLineImage(messageId);
              const ocrResultString = analyzeImageWithGemini(imageBlob, expectedType);
              const ocrData = JSON.parse(ocrResultString);
              
              // 紀錄進 Image_Log
              const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Image_Log');
              sheet.appendRow(['IMG_' + messageId, userId, new Date(), 'LINE_ATTACHMENT', ocrResultString, 'PENDING']);
              
              if (ocrData.need_retry) {
                 replyToLine(replyToken, "⚠️ 影像模糊或無法辨識，請重新拍攝。\n(原因：" + ocrData.reason + ")");
                 return;
              }

              // 將解析結果存入暫存區，並將狀態切換為等待確認
              updateUserState(userId, 'WAIT_CORRECTION', JSON.stringify(ocrData));

              // 組合給使用者看的文字
              let confirmText = `🔍 AI 辨識完成！請確認數值：\n\n`;
              if (ocrData.record_type === 'blood_pressure') {
                 confirmText += `收縮壓 (SYS)：${ocrData.systolic}\n舒張壓 (DIA)：${ocrData.diastolic}\n心率 (PULSE)：${ocrData.pulse}`;
              } else {
                 confirmText += `體重：${ocrData.weight} kg`;
              }

              sendConfirmMessage(replyToken, confirmText);
              
            } catch (e) {
              logError("Image Process Error", e.toString(), "");
              replyToLine(replyToken, "❌ 解析發生錯誤，請查看 Error Log。");
            } 
          }
        }
      });
    }
    
    return ContentService.createTextOutput("OK");
    
  } catch (error) {
    // 捕捉所有未預期的錯誤，並寫入 Sys_Error_Log
    const rawData = e && e.postData ? e.postData.contents : 'No data';
    logError(error.message, error.stack, rawData);
    
    // 即使系統報錯，也必須回傳 OK 給 LINE，防止它因為 Timeout 而瘋狂重試
    return ContentService.createTextOutput("OK"); 
  }
}