// ReportService.gs

/**
 * 產生指定天數內的看診總結報告
 */
/**
 * 產生看診總結報告 (自動以最後一次回診日為起點)
 */
/**
 * 產生看診總結報告 (自動以最後一次回診日為起點，並整合體重變化)
 */
function generateVisitReport(userId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const data = sheet.getDataRange().getValues();
  
  const lastVisitDate = getLastVisitDate(userId);
  let cutoff;
  let dateRangeText;

  if (lastVisitDate) {
    cutoff = lastVisitDate;
    let daysDiff = Math.floor((new Date() - cutoff) / (1000 * 60 * 60 * 24));
    dateRangeText = `上次回診 (${Utilities.formatDate(cutoff, "Asia/Taipei", "yyyy/MM/dd")}) 至今，共 ${daysDiff} 天`;
  } else {
    // 沒設定過回診日，預設撈 90 天
    daysDiff = 90;
    cutoff = new Date(new Date().getTime() - (30 * 24 * 60 * 60 * 1000));
    dateRangeText = "最近 90 天 (尚未設定回診日)";
  }

  let sysList = [], diaList = [], weightList = [];
  let highBpCount = 0;

  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === userId) {
      let logDate = new Date(data[i][2]);
      if (logDate >= cutoff) {
        if (data[i][3] === 'blood_pressure') {
          let sys = Number(data[i][4]);
          let dia = Number(data[i][5]);
          sysList.push(sys);
          diaList.push(dia);
          if (sys >= 140 || dia >= 90) highBpCount++;
        } else if (data[i][3] === 'weight') {
          weightList.push(Number(data[i][7])); // 體重存放在 index 7 (H欄)
        }
      }
    }
  }

  if (sysList.length === 0) return `⚠️ 找不到 ${dateRangeText} 的血壓紀錄喔！`;

  const avgSys = Math.round(sysList.reduce((a, b) => a + b, 0) / sysList.length);
  const avgDia = Math.round(diaList.reduce((a, b) => a + b, 0) / diaList.length);

  // 計算體重變化
  let weightTrendText = "期間內無測量";
  if (weightList.length > 0) {
    const startWeight = weightList[0];
    const endWeight = weightList[weightList.length - 1];
    const diff = (endWeight - startWeight).toFixed(1);
    const diffSign = diff > 0 ? "+" : "";
    weightTrendText = `${startWeight}kg ➔ ${endWeight}kg (變化: ${diffSign}${diff}kg)`;
  }

  const stats = {
    count: sysList.length,
    avg: `${avgSys}/${avgDia}`,
    max: `${Math.max(...sysList)}/${Math.max(...diaList)}`,
    min: `${Math.min(...sysList)}/${Math.min(...diaList)}`,
    highBpCount: highBpCount,
    weightTrend: weightTrendText // 新增體重變數
  };

  return analyzeReportWithGemini(stats, dateRangeText);
}