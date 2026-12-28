/**
 * Despliega un script ligero (wrapper) vinculado a la Master Script Library
 * en una lista de Google Sheets de clientes.
 *
 * Requisitos previos:
 * 1. Activar "Google Apps Script API" en el proyecto de Google Cloud asociado.
 * 2. Incluir el scope "https://www.googleapis.com/auth/script.projects" en appsscript.json.
 */
function deployToClientSheets() {
  const MASTER_LIBRARY_ID = 'ID_DE_LA_BIBLIOTECA_MAESTRA';
  const MASTER_LIBRARY_VERSION = '1';

  const clientUrls = [
    'https://docs.google.com/spreadsheets/d/SHEET_ID_1/edit',
    'https://docs.google.com/spreadsheets/d/SHEET_ID_2/edit'
  ];

  const token = ScriptApp.getOAuthToken();

  clientUrls.forEach(url => {
    const spreadsheetId = extractIdFromUrl(url);
    if (!spreadsheetId) {
      Logger.log(`URL inválida: ${url}`);
      return;
    }

    try {
      // 1. Crear proyecto de Apps Script vinculado a la hoja del cliente
      const createRes = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects', {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: `Bearer ${token}` },
        payload: JSON.stringify({
          title: 'Client Financial Tools',
          parentId: spreadsheetId
        })
      });

      const scriptId = JSON.parse(createRes.getContentText()).scriptId;

      // 2. Definir el manifiesto (vinculando la Master Library) y el código puente
      const manifest = {
        timeZone: 'America/New_York',
        dependencies: {
          libraries: [
            {
              userSymbol: 'MasterLib',
              libraryId: MASTER_LIBRARY_ID,
              version: MASTER_LIBRARY_VERSION
            }
          ]
        },
        exceptionLogging: 'STACKDRIVER',
        runtimeVersion: 'V8'
      };

      const wrapperCode = `
        function onOpen() { MasterLib.onOpen(); }
        function promptAdminAccess() { MasterLib.promptAdminAccess(); }
        function generateReportToSheet() { MasterLib.generateReportToSheet(); }
        function generateReportToGmail() { MasterLib.generateReportToGmail(); }
        function lockAdminAccess() { MasterLib.lockAdminAccess(); }
      `;

      // 3. Inyectar los archivos en el proyecto del cliente
      UrlFetchApp.fetch(`https://script.googleapis.com/v1/projects/${scriptId}/content`, {
        method: 'put',
        contentType: 'application/json',
        headers: { Authorization: `Bearer ${token}` },
        payload: JSON.stringify({
          files: [
            { name: 'appsscript', type: 'JSON', source: JSON.stringify(manifest, null, 2) },
            { name: 'Code', type: 'SERVER_JS', source: wrapperCode }
          ]
        })
      });

      Logger.log(`Despliegue exitoso en: ${spreadsheetId} (Script ID: ${scriptId})`);
    } catch (e) {
      Logger.log(`Error desplegando en ${spreadsheetId}: ${e.message}`);
    }
  });
}

/**
 * Extrae el ID de una URL de Google Sheets.
 */
function extractIdFromUrl(url) {
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}
