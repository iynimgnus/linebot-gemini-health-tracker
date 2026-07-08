# 🩺 AI BP & Weight Tracker | AI 智慧血壓體重管理機器人

[![Language](https://img.shields.io/badge/Language-JavaScript%20(GAS)-yellow.svg)](#)
[![API](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-blue.svg)](#)
[![Platform](https://img.shields.io/badge/Platform-LINE%20Bot-00C300.svg)](#)

> 🌍 **Language Selection**
> * [🇺🇸 English Description](#-english-description)
> * [🇹🇼 中文說明 (Traditional Chinese)](#-中文說明-traditional-chinese)

---

# 🇺🇸 English Description

A clinical-grade personal health management assistant built on **LINE Messaging API**, **Google Apps Script (GAS)**, and **Gemini 2.5 Flash**. 

Simply send a photo of a blood pressure monitor or weight scale to the LINE Bot. The AI automatically detects the device type and extracts the data. The system features professional clinical charts (Scatter Plots, Box Plots) and generates AI-summarized medical reports tailored for physicians' quick review.

## ✨ Core Features

* **📸 Zero-Click Multi-modal OCR**
  * No buttons needed. Just upload a photo, and Gemini AI auto-detects whether it's a BP monitor or a weight scale, precisely extracting systolic, diastolic, pulse, and weight.
* **🛡️ Robust State Machine & Error Handling**
  * Supports image retry and manual data overwrite.
  * Built-in Webhook deduplication mechanism to prevent double-entry caused by LINE API timeouts.
* **📊 Clinical Data Visualization**
  * **Scatter Plot**: Plots BP data against L-shaped hypertension guideline background zones (Normal, Elevated, Stage 1, Stage 2).
  * **Box Plot**: Compares pre-visit and post-visit BP distributions to evaluate medication efficacy.
  * **Trend Line**: Tracks 90-day long-term BP and weight changes.
* **👩‍⚕️ AI Medical Report**
  * Dynamically tracks the "Last Clinic Visit Date", aggregates all extremes, averages, and abnormal triggers within the period, and generates a standardized summary report via AI.

## 🏗️ System Architecture

Modular Service architecture for high scalability and maintainability:

```text
LINE Bot (Frontend UI)
   │
Google Apps Script (Backend)
   │
   ├── Router.gs            # Webhook routing & deduplication
   ├── Config.gs            # Global variables & API Keys
   ├── LineService.gs       # LINE API wrapper (Rich Menu, Quick Reply)
   ├── StateMachine.gs      # Conversation state controller
   ├── AIService.gs         # Gemini 2.5 Flash JSON strict OCR
   ├── ChartService.gs      # QuickChart engine for medical plotting
   ├── ReportService.gs     # Data aggregation & AI report generation
   └── DatabaseService.gs   # Google Sheets CRUD wrapper
```

## 🗄️ Database Schema (Google Sheets)

1. `User_Profile`: Basic user data.
2. `User_State`: Current conversation state (e.g., `WAIT_MANUAL_BP`).
3. `Health_Log`: Master health data log.
4. `Clinic_Visits`: Timeline milestones for dynamic report intervals.
5. `Sys_Webhook_Log`: Event ID tracking.
6. `Sys_Error_Log`: Global error catching.
7. `Image_Log`: OCR tracing.
8. `Chart_Log`: Chart usage statistics.

## 🛠️ Installation

1. **Google Sheets Setup**: Create a new spreadsheet. Copy the `Spreadsheet ID`. Paste all `.gs` files into Apps Script. Run `initDatabase()` to auto-generate all 8 sheets.
2. **Environment Variables**: Open `Config.gs` and fill in your `SHEET_ID`, `LINE_ACCESS_TOKEN`, and `GEMINI_API_KEY`.
3. **Deploy Web App**: Deploy as a Web App in GAS (Execute as: Me, Access: Anyone). Copy the `Web App URL`.
4. **LINE Setup**: Paste the URL into the LINE Developer Console's Webhook URL. Setup a Rich Menu in the LINE Official Account Manager with commands like `🏥 看診報告`, `📊 血壓分析`, `📊 回診對比`, and `⚙️ 更多設定`.

## 📝 Usage

* **Direct Log**: Send a photo of the blood pressure monitor or scale directly.
* **Manual Correction**: If the AI OCR needs adjustment, click the "✏️ 修改數值" (Edit Values) button to manually overwrite.
* **Set Clinic Visit**: Send `📝 紀錄回診` and enter the date (e.g., 2026-07-01). The system will use this as the anchor for the next report and comparison charts.

## ⚠️ Disclaimer
This project is open-source software for personal health tracking. AI OCR and generated reports **DO NOT replace professional medical diagnosis**. Always consult a licensed physician for clinical interpretation.

## 📄 License
This project is licensed under the [MIT License](LICENSE).

---
<br>

# 🇹🇼 中文說明 (Traditional Chinese)

這是一個基於 **LINE Messaging API**、**Google Apps Script (GAS)** 與 **Gemini 2.5 Flash** 打造的臨床級個人健康管理助理。

只需將血壓計或體重計的面板拍照傳給機器人，AI 即會自動辨識設備並提取數值。系統內建專業的醫療級圖表分析（包含高血壓指引落點散佈圖、回診對比盒鬚圖），並能自動生成符合醫師閱讀習慣的「看診專用報告」。

## ✨ 核心特色

* **📸 全自動多模態視覺辨識 (Zero-Click OCR)**
  * 無須點擊按鈕，直接傳送照片，Gemini AI 會自動判斷是「血壓計」或「體重計」，並精準萃取收縮壓、舒張壓、心率及體重。
* **🛡️ 嚴謹的狀態機與防呆機制 (State Machine)**
  * 支援影像辨識失敗重試、數值手動覆寫修正。
  * 內建 Webhook 去重機制，防止 LINE 逾時重試導致的資料重複寫入。
* **📊 臨床級圖表渲染 (Clinical Data Visualization)**
  * **血壓落點散佈圖 (Scatter Plot)**：依據高血壓治療指引，繪製 L 型正常/警戒/異常背景色塊，一眼看出血壓集中趨勢。
  * **回診前後盒鬚圖 (Box Plot)**：切分「上次回診前」與「本次看診」兩個週期的數據，視覺化呈現用藥調整後的波動與極端值。
  * **體重與血壓趨勢 (Trend Line)**：追蹤最近 90 天的長期變化。
* **👩‍⚕️ AI 看診專用報告 (Medical Report)**
  * 動態追蹤「上次回診日」，一鍵撈取該區間所有極值、平均值與異常次數，交由 AI 產出固定模板的摘要報告，大幅節省醫病溝通時間。

## 🏗️ 系統架構 

全面揚棄單一檔案的義大利麵條寫法，採用模組化 Service 架構，具備極高的可擴充性與維護性：

```text
LINE Bot (Frontend UI)
   │
Google Apps Script (Backend)
   │
   ├── Router.gs            # Webhook 總路由與防呆攔截
   ├── Config.gs            # 系統全域變數與金鑰管理
   ├── LineService.gs       # LINE API 封裝 (圖片下載、Quick Reply、Rich Menu)
   ├── StateMachine.gs      # 對話狀態機控制 (文字指令攔截)
   ├── AIService.gs         # 封裝 Gemini 2.5 Flash 嚴格 JSON 輸出限制
   ├── ChartService.gs      # 封裝 QuickChart 引擎，繪製醫療圖表
   ├── ReportService.gs     # 撈取時間軸數據並交接給 AI 生成報告
   └── DatabaseService.gs   # Google Sheets 資料庫 CRUD 封裝
```

## 🗄️ 資料庫設計 (Google Sheets)

1. `User_Profile`：使用者基本資料 (供未來擴充 BMI 等運算)。
2. `User_State`：紀錄使用者當前的對話狀態 (如 `WAIT_MANUAL_BP`)。
3. `Health_Log`：健康數據總表，包含完整的醫療維度 (血壓、心率、體重等)。
4. `Clinic_Visits`：回診時間軸紀錄，用於動態切分報告區間。
5. `Sys_Webhook_Log`：防護機制，阻擋 LINE 逾時重複觸發。
6. `Sys_Error_Log`：全域錯誤捕捉，記錄系統崩潰或 API 拒絕細節。
7. `Image_Log`：記錄影像解析結果，追蹤 OCR 成功率。
8. `Chart_Log`：統計圖表使用率。

## 🛠️ 安裝與部署指南

### 1. 準備 Google 試算表
1. 建立一個全新的 Google 試算表，並記下網址中的 `Spreadsheet ID`。
2. 開啟擴充功能 -> Apps Script。
3. 將本專案的所有 `.gs` 檔案複製到 Apps Script 編輯器中。
4. 執行一次 `DatabaseService.gs` 中的 `initDatabase()` 函數，系統會自動建置好上述 8 張關聯表與標題欄。

### 2. 環境變數設定
打開 `Config.gs`，填入你的專屬金鑰：`SHEET_ID`、`LINE_ACCESS_TOKEN`、`GEMINI_API_KEY`。

### 3. 部署與授權
點擊右上角「部署」->「新增部署作業」，類型選擇 **網頁應用程式 (Web App)**，權限設定為 **所有人 (Anyone)**。完成部署後，複製產生的 `Web App URL`。*(註：首次部署需授權 Google 帳號允許連線至外部服務)*

### 4. LINE Bot 設定
將剛才複製的 URL 貼上至 LINE Developers Console 的 **Webhook URL** 欄位。建議在官方後台設定「6 宮格」圖文選單，綁定：`🏥 看診報告`、`📊 血壓分析`、`📊 回診對比`、`⚙️ 更多設定` 等指令。

## 📝 使用說明 (Usage)

* **直接記錄**：無須點擊按鈕，直接對機器人傳送血壓計或體重計照片即可。
* **手動修正**：若 AI 辨識有誤，點擊「✏️ 修改數值」即可直接輸入正確數字。
* **設定回診**：輸入 `📝 紀錄回診` 並輸入日期 (如 2026-07-01)，系統將自動以此作為下次報告與圖表的切分點。

## ⚠️ 免責聲明
本專案為開源軟體，僅供個人健康數據記錄與視覺化參考。AI 辨識數值與分析報告**不可替代專業醫師之診斷與治療**。請務必將相關數據交由具備執照之專業醫療人員進行臨床判讀。

## 📄 授權條款 (License)
This project is licensed under the [MIT License](LICENSE).