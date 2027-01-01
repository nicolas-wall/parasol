// Formulario del premio: pide el mail y le pide al servidor (tools/premio.gs) que guarde el dato y mande el codigo. El codigo nunca pasa por esta pagina: si viajara aca, cualquiera lo leeria sin dejar el mail.
// Sin `url` en worlds.json funciona como demostracion: no guarda ni manda nada, y lo dice.
const $ = (root, k) => root.querySelector(`[data-k="${k}"]`), OK = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
export class Prize {
  constructor(root, src = '') {
    this.root = root; this.src = src; this.form = $(root, 'form'); this.done = $(root, 'done'); this.sent = false;
    this.form.addEventListener('submit', e => { e.preventDefault(); this.send(); }); for (const b of root.querySelectorAll('[data-k="close"]')) b.onclick = () => this.close();
    // el teclado del iPhone tapa lo que esta pegado abajo: la hoja sube con el
    const v = window.visualViewport, lift = () => { root.style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'; root.style.maxHeight = v.height + 'px'; }; if (v) { v.addEventListener('resize', lift); v.addEventListener('scroll', lift); }
  }
  open(world) { if (this.sent || !world.prize) return; this.world = world; $(this.root, 'title').textContent = world.prize.title; this.root.hidden = false; }
  close() { document.activeElement?.blur?.(); this.root.hidden = true; }
  say(t) { const e = $(this.root, 'error'); e.textContent = t; e.hidden = !t; $(this.root, 'mail').setAttribute('aria-invalid', !!t); }
  async send() {
    const field = $(this.root, 'mail'), mail = field.value.trim(), btn = $(this.root, 'send'); if (mail.length > 120 || !OK.test(mail)) { this.say('Revisá el mail: tiene que ser como nombre@correo.com.'); return field.focus(); }
    this.say(''); btn.disabled = true; btn.textContent = 'Enviando…'; const url = this.world.prize.url;
    try {
      if (url) {      // text/plain: asi el navegador no hace una consulta previa que Apps Script no sabe contestar
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ mail, novedades: $(this.root, 'news').checked, mundo: this.world.id, src: this.src, web: $(this.root, 'web').value }), signal: AbortSignal.timeout?.(20000) }), a = await r.json(); if (!a.ok) throw Object.assign(new Error(a.error), { told: a.error });
      }
      this.sent = true; document.activeElement?.blur?.(); $(this.root, 'to').textContent = mail; $(this.root, 'head').textContent = url ? 'Revisá tu mail' : 'Así llega el premio'; $(this.root, 'real').hidden = !url; $(this.root, 'demo').hidden = !!url; this.form.hidden = true; this.done.hidden = false;
    } catch (e) { console.warn('premio', e); this.say(e.told || 'No se pudo enviar. Revisá la conexión y probá de nuevo.'); }
    btn.disabled = false; btn.textContent = 'Enviarme el código';
  }
}
