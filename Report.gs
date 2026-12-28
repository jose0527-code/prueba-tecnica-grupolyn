/**
 * Procesa los datos de la pestaña 'Monthly Budget' y calcula totales y desviaciones.
 * @returns {Array<Object>} Lista de categorías analizadas.
 */
function analyzeMonthlyBudget() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.BUDGET_SHEET_NAME);

  if (!sheet) {
    throw new Error(`No se encontró la pestaña "${CONFIG.BUDGET_SHEET_NAME}".`);
  }

  const data = sheet.getDataRange().getValues();
  const categories = {};

  for (let i = 1; i < data.length; i++) {
    const [category, item, plannedRaw, actualRaw] = data[i];
    if (!category || !item) continue;

    const planned = Number(plannedRaw) || 0;
    const actual = Number(actualRaw) || 0;

    if (!categories[category]) {
      categories[category] = {
        name: category,
        totalPlanned: 0,
        totalActual: 0,
        items: []
      };
    }

    categories[category].totalPlanned += planned;
    categories[category].totalActual += actual;
    categories[category].items.push({
      name: item,
      planned,
      actual,
      diff: actual - planned
    });
  }

  return Object.values(categories).map(cat => {
    const diff = cat.totalActual - cat.totalPlanned;
    const pctDeviation = cat.totalPlanned > 0 ? diff / cat.totalPlanned : 0;
    const isSignificant = Math.abs(pctDeviation) >= CONFIG.DEVIATION_THRESHOLD;

    const drivers = isSignificant
      ? cat.items
          .filter(it => (diff > 0 ? it.diff > 0 : it.diff < 0))
          .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
          .slice(0, 3)
      : [];

    return {
      ...cat,
      diff,
      pctDeviation,
      isSignificant,
      drivers
    };
  });
}

/**
 * Opción A: Genera el reporte formateado en una pestaña separada (en español).
 */
function generateReportToSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const results = analyzeMonthlyBudget();

  let reportSheet = ss.getSheetByName(CONFIG.REPORT_SHEET_NAME);
  if (reportSheet) {
    reportSheet.clear();
  } else {
    reportSheet = ss.insertSheet(CONFIG.REPORT_SHEET_NAME);
  }

  reportSheet.appendRow(['Categoría', 'Planificado', 'Real', 'Variación (%)', 'Notas / Principales Responsables']);
  reportSheet.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#e8f0fe');

  let currentRow = 2;

  results.forEach(cat => {
    const pctText = `${(cat.pctDeviation * 100).toFixed(1)}%`;
    reportSheet.getRange(currentRow, 1, 1, 5).setValues([[
      cat.name,
      cat.totalPlanned,
      cat.totalActual,
      pctText,
      cat.isSignificant ? 'Desviación significativa' : 'Dentro del presupuesto'
    ]]);

    reportSheet.getRange(currentRow, 2, 1, 2).setNumberFormat('$#,##0.00');
    currentRow++;

    if (cat.isSignificant) {
      const status = cat.pctDeviation > 0 ? 'por encima' : 'por debajo';
      const absPct = Math.abs(cat.pctDeviation * 100).toFixed(0);

      reportSheet.getRange(currentRow, 1, 1, 5).merge()
        .setValue(`${cat.name} está ${status} del presupuesto en un ${absPct}%.`)
        .setFontWeight('bold')
        .setFontColor('#b71c1c')
        .setBackground('#fce8e6');
      currentRow++;

      cat.drivers.forEach(driver => {
        const line = `- ${driver.name}: $${driver.actual.toLocaleString()} (Real) vs $${driver.planned.toLocaleString()} (Planificado)`;
        reportSheet.getRange(currentRow, 1, 1, 5).merge()
          .setValue(line)
          .setBackground('#fff5f5');
        currentRow++;
      });

      currentRow++;
    }
  });

  reportSheet.autoResizeColumns(1, 5);
  ss.setActiveSheet(reportSheet);
  SpreadsheetApp.getUi().alert('Reporte generado en la pestaña "' + CONFIG.REPORT_SHEET_NAME + '".');
}

/**
 * Opción B: Crea un borrador de correo en Gmail listo para enviar al cliente (en español).
 */
function generateReportToGmail() {
  const results = analyzeMonthlyBudget();
  const ssName = SpreadsheetApp.getActiveSpreadsheet().getName();

  let body = `Hola,\n\nAquí tienes el resumen del Reporte Comparativo Mensual para ${ssName}:\n\n`;

  results.forEach(cat => {
    body += `${cat.name}: $${cat.totalActual.toLocaleString()} (Real) vs $${cat.totalPlanned.toLocaleString()} (Planificado)\n`;

    if (cat.isSignificant) {
      const status = cat.pctDeviation > 0 ? 'por encima' : 'por debajo';
      const absPct = Math.abs(cat.pctDeviation * 100).toFixed(0);
      body += `\n  ${cat.name} está ${status} del presupuesto en un ${absPct}%.\n`;

      cat.drivers.forEach(driver => {
        body += `  - ${driver.name}: $${driver.actual.toLocaleString()} (Real) vs $${driver.planned.toLocaleString()} (Planificado)\n`;
      });
      body += `\n`;
    }
  });

  body += `\nSaludos cordiales,\nEquipo de Consultoría Financiera`;

  GmailApp.createDraft(
    '',
    `Reporte Comparativo Mensual - ${ssName}`,
    body
  );

  SpreadsheetApp.getUi().alert('Borrador creado exitosamente en tu cuenta de Gmail.');
}
