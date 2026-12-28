Prueba Técnica – GrupoLyN (Google Sheets + Apps Script)

Enlace al repositorio de GitHub:
https://github.com/jose0527-code/prueba-tecnica-grupolyn

1. Cómo probar la solución
- Al abrir la hoja de cálculo, aparecerá el menú personalizado "Admin" en la barra superior.
- Hacer clic en "Admin > Desbloquear menú Admin" e ingresar el código: GRUPOLYN2026.
- Una vez desbloqueado, se habilitan las opciones para generar el reporte en una pestaña nueva ("Reporte Comparativo Mensual") o como borrador listo para enviar en Gmail.

2. Enfoque técnico y modularidad
El código se dividió en tres módulos independientes para facilitar su mantenimiento:
- Menu.gs: Controla el menú dinámico y la sesión del administrador usando PropertiesService.getUserProperties().
- Report.gs: Procesa los datos del presupuesto, agrupa por categoría, calcula desviaciones y genera tanto la hoja formateada como el borrador en Gmail.
- DeployBonus.gs: Implementa el despliegue masivo utilizando la Google Apps Script API (UrlFetchApp) para crear proyectos vinculados en cada archivo de cliente, enlazar la Master Script Library en el manifiesto (appsscript.json) e inyectar un script ligero (wrapper).

3. Suposiciones realizadas
- Se asumió una estructura tabular de 4 columnas para el presupuesto (Categoría, Concepto, Planificado, Real).
- Se definió un umbral de desviación significativa del 15% (configurable desde el objeto CONFIG).
- En un entorno de producción, el código de administrador se almacenaría en ScriptProperties en lugar de estar en el código fuente.
