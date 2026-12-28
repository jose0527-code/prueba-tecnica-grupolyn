/**
 * Configuración global.
 * En producción, el ADMIN_CODE debería guardarse en ScriptProperties
 * en lugar de estar escrito en el código fuente.
 */
const CONFIG = {
  ADMIN_CODE: 'GRUPOLYN2026', // Cambiar o mover a ScriptProperties
  AUTH_KEY: 'IS_ADMIN_AUTHENTICATED',
  BUDGET_SHEET_NAME: 'Presupuesto Mensual',
  REPORT_SHEET_NAME: 'Reporte Comparativo Mensual',
  DEVIATION_THRESHOLD: 0.15 // 15% de desviación significativa
};

/**
 * Se ejecuta automáticamente al abrir la hoja de cálculo.
 */
function onOpen() {
  buildAdminMenu();
}

/**
 * Construye el menú dinámicamente según si el usuario está autenticado.
 */
function buildAdminMenu() {
  const ui = SpreadsheetApp.getUi();
  const userProps = PropertiesService.getUserProperties();
  const isAuth = userProps.getProperty(CONFIG.AUTH_KEY) === 'true';

  const menu = ui.createMenu('Admin');

  if (!isAuth) {
    menu.addItem('🔓 Desbloquear menú Admin', 'promptAdminAccess');
  } else {
    menu
      .addItem('📊 Generar Reporte en Pestaña', 'generateReportToSheet')
      .addItem('✉️ Crear Borrador en Gmail', 'generateReportToGmail')
      .addSeparator()
      .addItem('🔒 Bloquear menú Admin', 'lockAdminAccess');
  }

  menu.addToUi();
}

/**
 * Solicita el código de administrador mediante un cuadro de diálogo.
 */
function promptAdminAccess() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt(
    'Acceso de Administrador',
    'Ingresa el código de administrador para habilitar las herramientas:',
    ui.ButtonSet.OK_CANCEL
  );

  if (response.getSelectedButton() !== ui.Button.OK) return;

  const enteredCode = response.getResponseText().trim();

  if (enteredCode === CONFIG.ADMIN_CODE) {
    PropertiesService.getUserProperties().setProperty(CONFIG.AUTH_KEY, 'true');
    buildAdminMenu(); // Reconstruye el menú con las opciones habilitadas
    ui.alert('Acceso concedido', 'El menú Admin ha sido desbloqueado.', ui.ButtonSet.OK);
  } else {
    ui.alert('Acceso denegado', 'El código ingresado es incorrecto.', ui.ButtonSet.OK);
  }
}

/**
 * Cierra la sesión de administrador y vuelve a ocultar las opciones.
 */
function lockAdminAccess() {
  PropertiesService.getUserProperties().deleteProperty(CONFIG.AUTH_KEY);
  buildAdminMenu();
  SpreadsheetApp.getUi().alert('Menú Admin bloqueado.');
}
