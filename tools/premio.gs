// Servidor del premio, para Google Apps Script. Guarda cada mail en una planilla de Google y manda el codigo desde tu Gmail. No hace falta contratar nada.
//
// Como ponerlo a andar:
// 1. Crear una planilla en https://sheets.new. En ella: Extensiones > Apps Script. Borrar lo que haya y pegar este archivo entero.
// 2. Implementar > Nueva implementación > tipo "Aplicación web". Ejecutar como: yo. Quién tiene acceso: cualquier persona. Autorizar con tu cuenta.
// 3. Copiar la dirección que termina en /exec y ponerla en `prize.url` de mundos/worlds.json.
//
// Para canjear: buscar el codigo en la planilla y escribir la fecha en la columna "Canjeado".
// Gmail gratis manda hasta 100 mails por dia. Para una campaña real conviene un servicio de envio con el dominio del lavadero.
const TOPE_DIARIO = 90, REENVIOS = 3, TITULOS = ['Fecha', 'Mail', 'Código', 'Acepta novedades', 'Mundo', 'Origen', 'Envíos', 'Canjeado'];
const NEGOCIO = 'Tu lavadero', COLOR = '#0B63C5';      // nombre y color que lleva el mail. Cuando haya un premio real, sacar AVISO
const AVISO = 'Esto es una demostración: el código no se canjea.';
const MAIL = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

function doPost(e) {
  const responder = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON), no = error => responder({ ok: false, error });
  let d; try { d = JSON.parse(e.postData.contents); } catch (x) { return no('No se entendió el pedido.'); }
  if (d.web) return responder({ ok: true });      // campo escondido: solo lo completan los robots
  const mail = String(d.mail || '').trim().toLowerCase(), limpio = t => String(t || '').replace(/[^\w-]/g, '').slice(0, 40); if (mail.length > 120 || !MAIL.test(mail)) return no('Revisá el mail.');
  const turno = LockService.getScriptLock(); if (!turno.tryLock(15000)) return no('Hay mucha gente a la vez. Probá en un minuto.');
  try {
    const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]; if (!hoja.getLastRow()) hoja.appendRow(TITULOS);
    const filas = hoja.getDataRange().getValues().slice(1), i = filas.findIndex(f => f[1] === mail), memoria = PropertiesService.getScriptProperties(), hoy = 'envios-' + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'), van = Number(memoria.getProperty(hoy) || 0);
    if (i >= 0 && Number(filas[i][6]) >= REENVIOS) return no('Ya te mandamos el código a ese mail. Fijate en correo no deseado.'); if (van >= TOPE_DIARIO) return no('Por hoy no quedan más premios. Volvé mañana.');
    let codigo, fila; if (i >= 0) { codigo = filas[i][2]; fila = i + 2; } else { const usados = new Set(filas.map(f => f[2])); do codigo = nuevo(); while (usados.has(codigo)); hoja.appendRow([new Date(), mail, codigo, d.novedades === true ? 'Sí' : 'No', limpio(d.mundo), limpio(d.src), 0, '']); fila = hoja.getLastRow(); }
    enviar(mail, codigo); hoja.getRange(fila, 7).setValue((i >= 0 ? Number(filas[i][6]) : 0) + 1); memoria.setProperty(hoy, String(van + 1)); return responder({ ok: true });
  } catch (x) { console.error(x); return no('No pudimos mandar el mail. Probá de nuevo en un rato.'); } finally { turno.releaseLock(); }
}
function nuevo() { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', h = Utilities.getUuid().replace(/-/g, ''); let c = ''; for (let k = 0; k < 6; k++) c += L[parseInt(h.substr(k * 2, 2), 16) % L.length]; return 'LAVA-' + c; }      // sin 0, O, 1, I ni L, que se confunden
function enviar(mail, codigo) {
  MailApp.sendEmail({ to: mail, name: NEGOCIO + ' (demostración)', subject: 'Tu código para el lavado: ' + codigo,
    body: 'Limpiaste el vidrio y ganaste un lavado.\n\nTu código: ' + codigo + '\n\n' + AVISO + '\nPara borrar tus datos, respondé este mail.',
    htmlBody: '<div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;color:#0C2238"><p style="font-size:14px;font-weight:bold;color:' + COLOR + '">' + NEGOCIO + '</p><h1 style="font-size:24px">Ganaste un lavado</h1><p style="font-size:16px;line-height:1.5">Limpiaste el vidrio. Mostrá este código para canjearlo:</p><p style="background:' + COLOR + ';color:#fff;font-size:30px;font-weight:bold;letter-spacing:3px;text-align:center;padding:22px;border-radius:8px">' + codigo + '</p><p style="font-size:12px;line-height:1.5;color:#777">' + AVISO + ' Para borrar tus datos, respondé este mail.</p></div>' });
}
