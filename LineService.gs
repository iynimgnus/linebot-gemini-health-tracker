// LineService.gs
function replyToLine(replyToken, text) {
  const url = 'https://api.line.me/v2/bot/message/reply';
  const payload = {
    replyToken: replyToken,
    messages: [{ type: 'text', text: text }]
  };
  
  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + LINE_ACCESS_TOKEN
    },
    payload: JSON.stringify(payload)
  };
  
  UrlFetchApp.fetch(url, options);
}

/**
 * 從 LINE 伺服器下載圖片二進位檔 (Blob)
 */
function getLineImage(messageId) {
  const url = 'https://api-data.line.me/v2/bot/message/' + messageId + '/content';
  const options = {
    'method': 'get',
    'headers': {
      'Authorization': 'Bearer ' + LINE_ACCESS_TOKEN
    }
  };
  const response = UrlFetchApp.fetch(url, options);
  return response.getBlob();
}

/**
 * 發送帶有 Quick Reply 按鈕的確認訊息
 */
function sendConfirmMessage(replyToken, text) {
  const url = 'https://api.line.me/v2/bot/message/reply';
  const payload = {
    replyToken: replyToken,
    messages: [{
      type: 'text',
      text: text,
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '✅ 正確寫入', text: '✅ 正確寫入' } },
          { type: 'action', action: { type: 'message', label: '✏️ 修改數值', text: '✏️ 修改數值' } },
          { type: 'action', action: { type: 'message', label: '🔄 取消重來', text: '重置' } }
        ]
      }
    }]
  };

  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + LINE_ACCESS_TOKEN
    },
    payload: JSON.stringify(payload)
  };

  UrlFetchApp.fetch(url, options);
}

/**
 * 回覆圖片訊息給使用者
 */
function replyImageToLine(replyToken, imageUrl, text = "") {
  const url = 'https://api.line.me/v2/bot/message/reply';
  const messages = [];
  
  // 如果有附帶文字，先塞入文字氣泡
  if (text) {
    messages.push({ type: 'text', text: text });
  }
  
  // 塞入圖片氣泡
  messages.push({
    type: 'image',
    originalContentUrl: imageUrl,
    previewImageUrl: imageUrl
  });

  const payload = {
    replyToken: replyToken,
    messages: messages
  };
  
  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + LINE_ACCESS_TOKEN
    },
    payload: JSON.stringify(payload)
  };
  
  UrlFetchApp.fetch(url, options);
}

/**
 * 發送「更多設定」的 Quick Reply 選單
 */
function sendMoreOptionsMenu(replyToken) {
  const url = 'https://api.line.me/v2/bot/message/reply';
  const payload = {
    replyToken: replyToken,
    messages: [{
      type: 'text',
      text: '⚙️ 請選擇您要使用的進階功能：',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '📈 近90天血壓', text: '📈 最近90天' } },
          { type: 'action', action: { type: 'message', label: '📉 體重趨勢', text: '📉 體重趨勢' } },
          { type: 'action', action: { type: 'message', label: '📝 紀錄回診日', text: '📝 紀錄回診' } },
          { type: 'action', action: { type: 'message', label: '🔄 重置系統狀態', text: '重置' } }
        ]
      }
    }]
  };

  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + LINE_ACCESS_TOKEN
    },
    payload: JSON.stringify(payload)
  };

  UrlFetchApp.fetch(url, options);
}
