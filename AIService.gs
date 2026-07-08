// AIService.gs

function analyzeImageWithGemini(imageBlob, expectedType) {
  const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + GEMINI_API_KEY;

  const base64Image = Utilities.base64Encode(imageBlob.getBytes());
  const mimeType = imageBlob.getContentType() || 'image/jpeg';

  // 嚴格的 Prompt 限制
  // const systemInstruction = `
  // You are a highly precise OCR and medical data extraction assistant.
  // Expected device type: ${expectedType} (blood_pressure or weight).
  
  // If successful, output format:
  // {"record_type":"blood_pressure", "systolic":120, "diastolic":80, "pulse":72, "confidence":0.98, "need_retry":false}
  // or
  // {"record_type":"weight", "weight":75.5, "confidence":0.99, "need_retry":false}

  // If the image is blurry, not a monitor, or unreadable, output:
  // {"need_retry":true, "reason":"blur_or_invalid"}
  // `;

  // 移除原本的 Expected device type 限制，改為要求 AI 自動判斷
  const systemInstruction = `
  You are a highly precise OCR and medical data extraction assistant.
  Please auto-detect whether the uploaded image is a blood pressure monitor or a weight scale.
  
  If it is a blood pressure monitor, output format MUST be exactly:
  {"record_type":"blood_pressure", "systolic":120, "diastolic":80, "pulse":72, "confidence":0.98, "need_retry":false}
  
  If it is a weight scale, output format MUST be exactly:
  {"record_type":"weight", "weight":75.5, "confidence":0.99, "need_retry":false}

  If the image is blurry, not a monitor, or unreadable, output:
  {"need_retry":true, "reason":"blur_or_invalid"}
  `;

  const payload = {
    "contents": [
      {
        "parts": [
          {"text": systemInstruction},
          {
            "inline_data": {
              "mime_type": mimeType,
              "data": base64Image
            }
          }
        ]
      }
    ],
    "generationConfig": {
      "responseMimeType": "application/json" // 強制要求回傳 JSON 格式
    }
  };

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': JSON.stringify(payload),
    'muteHttpExceptions': true
  };

  const response = UrlFetchApp.fetch(apiUrl, options);
  const json = JSON.parse(response.getContentText());
  
  try {
    // 回傳乾淨的 JSON 字串
    return json.candidates[0].content.parts[0].text; 
  } catch (e) {
    logError("Gemini API Error", e.toString(), response.getContentText());
    return JSON.stringify({"need_retry": true, "reason": "api_parse_error"});
  }
}

/**
 * 呼叫 Gemini 產生結構化醫療報告
 */
/**
 * 呼叫 Gemini 產生結構化醫療報告 (整合體重參數)
 */
function analyzeReportWithGemini(stats, dateRangeText) { 
  const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + GEMINI_API_KEY;

  const prompt = `
  你是一位專業的 AI 醫療助理。請根據以下的血壓與體重統計數據，產生一份給醫師看的簡明看診報告。
  測量區間：${dateRangeText}
  總測量次數：${stats.count} 次
  平均血壓：${stats.avg}
  最高極值：${stats.max}
  最低極值：${stats.min}
  高血壓二級(大於140/90)次數：${stats.highBpCount} 次
  體重變化趨勢：${stats.weightTrend}

  請嚴格依照以下格式輸出（不要加入任何 Markdown 符號如 ** 或 #）：
  一、資料期間
  ${dateRangeText}
  —————————
  總測量次數：${stats.count} 次
  —————————
  平均血壓：${stats.avg}
  —————————
  最高極值：${stats.max}
  —————————
  最低極值：${stats.min}
  —————————
  異常觸發次數：${stats.highBpCount} 次
  —————————
  體重變化趨勢：${stats.weightTrend}
  —————————
  【AI 綜合分析】
  (請根據血壓波動與體重變化數據，給出約 50 字以內的客觀趨勢總結，若體重有顯著增減請特別提及)
  —————————
  【建議詢問醫師事項】
  (請列出 1~2 點給患者回診時問醫師的具體建議)
  `;

  const payload = {
    "contents": [{"parts": [{"text": prompt}]}]
  };

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': JSON.stringify(payload),
    'muteHttpExceptions': true
  };

  try {
    const response = UrlFetchApp.fetch(apiUrl, options);
    const json = JSON.parse(response.getContentText());
    return json.candidates[0].content.parts[0].text.trim();
  } catch (e) {
    logError("Gemini Report Error", e.toString());
    return "❌ AI 報告生成失敗，請稍後再試。";
  }
}
