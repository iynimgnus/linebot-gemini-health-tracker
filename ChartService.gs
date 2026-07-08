// ChartService.gs

/**
 * 繪製最近 N 天的血壓雙線趨勢圖
 */
function getTrendChartUrl(userId, days = 30) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const data = sheet.getDataRange().getValues();
  
  let labels = [];
  let sysData = [];
  let diaData = [];
  
  // 計算時間裁切點
  const now = new Date();
  const cutoff = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
  
  // 從第 2 列開始讀取 (跳過標題)，篩選該使用者且為血壓的紀錄
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[1] === userId && row[3] === 'blood_pressure') {
      const logDate = new Date(row[2]);
      if (logDate >= cutoff) {
        // 格式化日期作為 X 軸標籤 (如: 07/07)
        labels.push(Utilities.formatDate(logDate, "Asia/Taipei", "MM/dd"));
        sysData.push(row[4]); // 收縮壓
        diaData.push(row[5]); // 舒張壓
      }
    }
  }
  
  // 如果沒有資料，回傳 null
  if (sysData.length === 0) return null;

  // Chart.js 設定檔
  const chartConfig = {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        { 
          label: '收縮壓 (SYS)', 
          data: sysData, 
          borderColor: 'rgb(255, 99, 132)', // 紅色
          backgroundColor: 'rgba(255, 99, 132, 0.5)',
          fill: false,
          tension: 0.1 
        },
        { 
          label: '舒張壓 (DIA)', 
          data: diaData, 
          borderColor: 'rgb(54, 162, 235)', // 藍色
          backgroundColor: 'rgba(54, 162, 235, 0.5)',
          fill: false,
          tension: 0.1 
        }
      ]
    },
    options: {
      title: { display: true, text: `最近 ${days} 天血壓趨勢` },
      scales: {
        yAxes: [{
          ticks: { suggestedMin: 50, suggestedMax: 180 }
        }]
      }
    }
  };

  // 呼叫 QuickChart 取得短網址 (解決 LINE 網址長度限制)
  const payload = {
    chart: chartConfig,
    width: 600,
    height: 400,
    backgroundColor: 'white'
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    const response = UrlFetchApp.fetch('https://quickchart.io/chart/create', options);
    const result = JSON.parse(response.getContentText());
    return result.url; // 成功的話會拿到類似 https://quickchart.io/chart/render/zf-xxx 的短網址
  } catch (e) {
    logError("QuickChart API Error", e.toString());
    return null;
  }
}

/**
 * 繪製收縮壓 vs 舒張壓 散佈圖 (帶有高血壓指引背景色塊)
 */
/**
 * 繪製收縮壓 vs 舒張壓 散佈圖 (帶有高血壓指引背景色塊)
 */
function getScatterChartUrl(userId, days = 365) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const data = sheet.getDataRange().getValues();
  
  let scatterData = [];
  const now = new Date();
  const cutoff = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[1] === userId && row[3] === 'blood_pressure') {
      const logDate = new Date(row[2]);
      if (logDate >= cutoff) {
        scatterData.push({ x: row[5], y: row[4] });
      }
    }
  }
  
  if (scatterData.length === 0) return null;

  const chartConfig = {
    type: 'scatter',
    data: {
      datasets: [{
        label: '血壓落點',
        data: scatterData,
        backgroundColor: 'rgba(54, 162, 235, 1)',
        borderColor: 'white',
        borderWidth: 1,
        pointRadius: 6,
        pointHoverRadius: 8,
        xAxisID: 'x',
        yAxisID: 'y'
      }]
    },
    options: {
      // ⚠️ 標題更新
      title: { display: true, text: `血壓落點分析 (最終突破版)`, fontSize: 16 },
      scales: {
        xAxes: [{
          id: 'x',
          type: 'linear',
          position: 'bottom',
          scaleLabel: { display: true, labelString: '舒張壓 (DIA)' },
          ticks: { min: 50, max: 130 }
        }],
        yAxes: [{
          id: 'y',
          type: 'linear',
          position: 'left',
          scaleLabel: { display: true, labelString: '收縮壓 (SYS)' },
          ticks: { min: 70, max: 200 }
        }]
      },
      annotation: {
        drawTime: 'beforeDatasetsDraw',
        annotations: [
          { // 紅底
            type: 'box', xScaleID: 'x', yScaleID: 'y',
            xMin: 50, xMax: 130, yMin: 70, yMax: 200,
            backgroundColor: 'rgba(255, 99, 132, 0.3)', borderWidth: 0
          },
          { // 橘底
            type: 'box', xScaleID: 'x', yScaleID: 'y',
            xMin: 50, xMax: 90, yMin: 70, yMax: 140,
            backgroundColor: 'rgba(255, 159, 64, 0.3)', borderWidth: 0
          },
          { // 黃底
            type: 'box', xScaleID: 'x', yScaleID: 'y',
            xMin: 50, xMax: 85, yMin: 70, yMax: 130,
            backgroundColor: 'rgba(255, 206, 86, 0.3)', borderWidth: 0
          },
          { // 綠底
            type: 'box', xScaleID: 'x', yScaleID: 'y',
            xMin: 50, xMax: 80, yMin: 70, yMax: 120,
            backgroundColor: 'rgba(75, 192, 192, 0.3)', borderWidth: 0
          }
        ]
      }
    }
  };

  const payload = {
    chart: chartConfig,
    width: 601, // ⚠️ 寬度改為 601，強制生成全新的短網址
    height: 600,
    backgroundColor: 'white'
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    const response = UrlFetchApp.fetch('https://quickchart.io/chart/create', options);
    const result = JSON.parse(response.getContentText());
    return result.url + "?bypass=" + new Date().getTime(); 
  } catch (e) {
    logError("QuickChart Scatter Error", e.toString());
    return null;
  }
}

/**
 * 繪製回診前後的血壓盒鬚圖 (Box Plot)
 */
function getBoxPlotUrl(userId) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const data = sheet.getDataRange().getValues();
  
  // 1. 取得最後兩次回診日
  const visitDates = getLastTwoVisitDates(userId);
  if (visitDates.length === 0) return null; // 尚未設定過回診日
  
  const date1 = visitDates[0]; // 最近一次回診 (例如 7/1)
  // 如果只有設定過一次回診，前一個週期預設抓 30 天前
  const date2 = visitDates.length > 1 ? visitDates[1] : new Date(date1.getTime() - (30 * 24 * 60 * 60 * 1000));
  
  let sysPeriod1 = [], diaPeriod1 = []; // Period 1: date2 ~ date1
  let sysPeriod2 = [], diaPeriod2 = []; // Period 2: date1 ~ 至今
  
  // 2. 過濾並分裝資料
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[1] === userId && row[3] === 'blood_pressure') {
      const logDate = new Date(row[2]);
      const sys = Number(row[4]);
      const dia = Number(row[5]);
      
      if (logDate >= date2 && logDate < date1) {
        sysPeriod1.push(sys);
        diaPeriod1.push(dia);
      } else if (logDate >= date1) {
        sysPeriod2.push(sys);
        diaPeriod2.push(dia);
      }
    }
  }
  
  // 若兩段期間皆完全無資料，則無法繪圖
  if (sysPeriod1.length === 0 && sysPeriod2.length === 0) return null;
  
  // 防呆：若某區間空缺，給預設值 0 以免畫圖引擎報錯
  if (sysPeriod1.length === 0) { sysPeriod1 = [0]; diaPeriod1 = [0]; }
  if (sysPeriod2.length === 0) { sysPeriod2 = [0]; diaPeriod2 = [0]; }

  // 3. 設定動態標籤
  const label1 = `上次回診前\n(${Utilities.formatDate(date2, "Asia/Taipei", "MM/dd")}~${Utilities.formatDate(date1, "Asia/Taipei", "MM/dd")})`;
  const label2 = `本次(至今)\n(${Utilities.formatDate(date1, "Asia/Taipei", "MM/dd")}~)`;

  // 4. 設定 BoxPlot 組態
  const chartConfig = {
    type: 'boxplot',
    data: {
      labels: [label1, label2],
      datasets: [
        {
          label: '收縮壓 (SYS)',
          backgroundColor: 'rgba(255, 99, 132, 0.5)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 1,
          data: [sysPeriod1, sysPeriod2]
        },
        {
          label: '舒張壓 (DIA)',
          backgroundColor: 'rgba(54, 162, 235, 0.5)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1,
          data: [diaPeriod1, diaPeriod2]
        }
      ]
    },
    options: {
      title: { display: true, text: '回診前後血壓分佈對比 (盒鬚圖)', fontSize: 16 },
      legend: { position: 'top' }
    }
  };

  const payload = {
    chart: chartConfig,
    width: 600,
    height: 500,
    backgroundColor: 'white'
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    const response = UrlFetchApp.fetch('https://quickchart.io/chart/create', options);
    const result = JSON.parse(response.getContentText());
    return result.url + "?bypass=" + new Date().getTime(); // 強制破解快取
  } catch (e) {
    logError("QuickChart BoxPlot Error", e.toString());
    return null;
  }
}

/**
 * 繪製最近 N 天的體重趨勢圖
 */
function getWeightChartUrl(userId, days = 30) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Health_Log');
  const data = sheet.getDataRange().getValues();
  
  let labels = [];
  let weightData = [];
  
  const now = new Date();
  const cutoff = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    // row[3] 是 record_type，row[7] 是 weight
    if (row[1] === userId && row[3] === 'weight') {
      const logDate = new Date(row[2]);
      if (logDate >= cutoff) {
        labels.push(Utilities.formatDate(logDate, "Asia/Taipei", "MM/dd"));
        weightData.push(row[7]); 
      }
    }
  }
  
  if (weightData.length === 0) return null;

  // 計算極值以設定 Y 軸範圍，讓圖表波動更明顯
  const minWeight = Math.floor(Math.min(...weightData)) - 2;
  const maxWeight = Math.ceil(Math.max(...weightData)) + 2;

  const chartConfig = {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{ 
        label: '體重 (kg)', 
        data: weightData, 
        borderColor: 'rgb(75, 192, 192)', // 綠色
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: {
      title: { display: true, text: `最近 ${days} 天體重趨勢`, fontSize: 16 },
      scales: {
        yAxes: [{
          ticks: { min: minWeight, max: maxWeight }
        }]
      }
    }
  };

  const payload = {
    chart: chartConfig, width: 600, height: 400, backgroundColor: 'white'
  };

  const options = {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(payload)
  };

  try {
    const response = UrlFetchApp.fetch('https://quickchart.io/chart/create', options);
    return JSON.parse(response.getContentText()).url + "?v=" + new Date().getTime();
  } catch (e) {
    logError("QuickChart Weight Error", e.toString());
    return null;
  }
}
