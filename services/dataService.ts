import { SessionData, QuestionItem } from '../types';
import { QUESTIONS } from '../constants';

// ===========================================================================
// ⚠️ INSTRUCCIONES DE CONEXIÓN CON GOOGLE SHEETS
// ===========================================================================
//
// TU HOJA DE CÁLCULO OBJETIVO: 
// https://docs.google.com/spreadsheets/d/1PoCzIDedi6s_J2QTOg5aNM4o65FIGvzNwiFTKti43t0/edit?usp=sharing
//
// PASO 1: Ve a tu hoja > Extensiones > Apps Script.
// PASO 2: Pega el siguiente código (borra lo que haya):
//
/*
  function doPost(e) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Crear encabezados si la hoja está vacía
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "ID", "Fecha", "Condición", "Horas Sueño", "Estrés", 
        "Tiempo Consumo", "RT (ms)", "Precisión %", "Omisiones", "Comisiones",
        "Datos JSON"
      ]);
    }

    var data = JSON.parse(e.postData.contents);
    
    // Fila de datos
    var row = [
      data.participantId,
      data.timestamp,
      data.condition,
      data.hoursOfSleep,
      data.stressLevel,
      data.timeOfConsumption || "N/A",
      data.task_rt,
      data.task_accuracy,
      data.task_omissions,
      data.task_commissions,
      JSON.stringify(data)
    ];

    sheet.appendRow(row);
    return ContentService.createTextOutput(JSON.stringify({"result":"success"})).setMimeType(ContentService.MimeType.JSON);
  }
*/
//
// PASO 3: Implementar > Nueva implementación > Tipo: Aplicación Web > Acceso: CUALQUIER USUARIO.
// PASO 4: Copia la URL generada (termina en /exec) y pégala abajo.
// ===========================================================================

const GOOGLE_SCRIPT_URL = ""; 
// 👆 PEGA AQUÍ TU URL (Ej: "https://script.google.com/macros/s/AKfy.../exec")


/**
 * Prepares data for Google Sheets.
 */
export const exportToGoogleSheetsFormat = (data: SessionData) => {
  const flattened: Record<string, string | number> = {
    participantId: data.participantId,
    timestamp: data.timestamp,
    condition: data.condition,
    hoursOfSleep: data.hoursOfSleep,
    stressLevel: data.stressLevel,
    timeOfConsumption: data.timeOfConsumption || 'N/A',
    task_rt: data.taskResult ? data.taskResult.reactionTimeAvg.toFixed(2) : 'N/A',
    task_accuracy: data.taskResult ? (data.taskResult.accuracy * 100).toFixed(2) : 'N/A',
    task_omissions: data.taskResult ? data.taskResult.omissionErrors : 'N/A',
    task_commissions: data.taskResult ? data.taskResult.commissionErrors : 'N/A',
  };

  QUESTIONS.forEach(q => {
    flattened[q.id] = data.responses[q.id] ?? '';
  });

  return flattened;
};

export const saveSessionData = async (data: SessionData): Promise<boolean> => {
  const payload = exportToGoogleSheetsFormat(data);
  
  // Validation: Check if user pasted the spreadsheet URL instead of the Script URL
  if (GOOGLE_SCRIPT_URL.includes("docs.google.com/spreadsheets")) {
    alert("❌ Error de Configuración:\n\nHas pegado el enlace de la Hoja de Cálculo en lugar del enlace del Script.\n\nPor favor revisa las instrucciones en 'services/dataService.ts' para generar el enlace '/exec' correcto.");
    return false;
  }

  // 1. If no URL is configured, fallback to simulation (console log)
  if (!GOOGLE_SCRIPT_URL) {
    console.warn("⚠️ GOOGLE_SCRIPT_URL is empty. Data will NOT be saved to cloud.");
    console.log("------------------------------------------------");
    console.log("SIMULATING UPLOAD (DEV MODE)");
    console.log("PAYLOAD:", JSON.stringify(payload, null, 2));
    console.log("------------------------------------------------");
    
    // Simulate network delay
    return new Promise((resolve) => setTimeout(() => resolve(true), 1500));
  }

  // 2. Real Upload
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors", 
      headers: {
        "Content-Type": "text/plain",
      },
      body: JSON.stringify(payload),
    });

    console.log("Data sent to Google Sheets successfully");
    return true;

  } catch (error) {
    console.error("Error saving to Google Sheets:", error);
    alert("Hubo un error guardando los datos. Por favor avise al investigador.");
    return false;
  }
};

/**
 * Calculates a quick cognitive score based on reverse coding for the summary view.
 */
export const calculateRawScore = (responses: Record<string, number>) => {
  let totalScore = 0;
  let maxScore = 0;

  QUESTIONS.forEach(q => {
    if (q.type === 'BINARY') return; 
    
    const val = responses[q.id];
    if (val) {
      if (q.isReverse) {
        totalScore += (6 - val);
      } else {
        totalScore += val;
      }
      maxScore += 5;
    }
  });

  return { totalScore, maxScore };
};
