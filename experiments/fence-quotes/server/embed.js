/* Puts the fence planner inside a page. Usage: <div data-postline="your-yard"></div> and this script. */
(function () {
  var me = document.currentScript, origin = new URL(me ? me.src : location.href).origin;
  function fill() {
    document.querySelectorAll('[data-postline]:not([data-postline-on])').forEach(function (el) {
      var slug = el.getAttribute('data-postline'); if (!/^[a-z0-9-]{1,60}$/.test(slug)) return;
      el.setAttribute('data-postline-on', '');
      var f = document.createElement('iframe'), a = document.createElement('a'), size = function () { f.style.height = el.getAttribute('data-height') || (el.clientWidth < 700 ? '88vh' : '760px'); };
      f.src = origin + '/#/e/' + slug; f.title = el.getAttribute('data-title') || 'Fence planner'; f.loading = 'lazy'; f.allow = 'clipboard-write';
      f.style.cssText = 'display:block;width:100%;border:1px solid #c9cfd1;background:#fff'; size(); addEventListener('resize', size);
      a.href = origin + '/#/p/' + slug; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open the planner full screen'; a.style.cssText = 'display:inline-block;padding:12px 0';
      el.append(f, a);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
