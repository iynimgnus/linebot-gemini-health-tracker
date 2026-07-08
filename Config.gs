// Config.gs
const LINE_ACCESS_TOKEN = 'Line Token'; 
// SHEET_ID 已經在 DatabaseService.gs 中，這邊就放 LINE 的 Token 即可

const GEMINI_API_KEY = 'GOOGLE AI STUDIO API KEY'; // 新增這行


function triggerAuth() {
  // 這行沒有實際作用，只是為了逼 Google 跳出授權要求
  UrlFetchApp.fetch('https://www.google.com');
}
