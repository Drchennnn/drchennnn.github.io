if (!customElements.get('six-days')) {
  customElements.define('six-days', class extends HTMLElement {
    connectedCallback() {
      if (this.session) return;
      this.session = new AbortController();
      const signal = this.session.signal;
      const get = q => this.querySelector(q);
      const dialog = get('[data-dialog]');
      const board = get('[data-board]');
      const focus = get('[data-focus]');
      const port = get('[data-port]');
      const full = get('[data-full]');
      const alt = get('[data-alt]');
      const grid = get('[data-grid]');
      const zoom = get('[data-zoom]');
      const count = get('[data-count]');
      const items = Array.from(this.querySelectorAll('[data-plate]'), f => ({
        id: f.dataset.plate, twin: f.dataset.twin, part: f.dataset.part, src: f.querySelector('.six-image').href,
        number: f.querySelector('i').textContent, title: f.querySelector('h3').textContent,
        info: f.querySelector('small').textContent, caption: f.querySelector('p').textContent,
        alt: f.querySelector('img').alt, variant: f.querySelector('[data-variant]')?.textContent.replace(/[看↗\s]/g,'')
      }));
      const index = id => items.findIndex(item => item.id === id);
      let active = 0;
      function makeBoard() {
        if (board.firstChild) return;
        items.forEach((item, n) => {
          if (!n || items[n-1].part !== item.part) {
            const h = document.createElement('h3');
            h.textContent = item.part;
            board.append(h);
          }
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.pick = String(n);
          const image = document.createElement('img');
          image.loading = 'lazy';
          image.alt = '';
          image.src = item.src.replace(/\.webp$/, '-s.webp');
          button.append(image, item.number + '　' + item.title);
          board.append(button);
        });
      }
      function showGrid() {
        const wasOpen = dialog.open;
        makeBoard();
        board.hidden = false;
        focus.hidden = true;
        grid.textContent = '单张';
        count.textContent = items.length+' 幅';
        if (!wasOpen) dialog.showModal();
        board.querySelector('[aria-current]')?.removeAttribute('aria-current');
        const current = board.querySelector('[data-pick="'+ active +'"]');
        current.setAttribute('aria-current','true');
        current.focus({preventScroll:true});
        current.scrollIntoView({block: 'nearest',behavior:'instant'});
      }
      function setZoom(large) {
        const w = full.clientWidth;
        port.classList.toggle('big',large);
        full.style.width = large ? Math.max(full.naturalWidth, Math.ceil(w*1.6))+'px' : '';
        zoom.textContent = large ? '适应屏幕' : '放大';
        zoom.setAttribute('aria-pressed',String(large));
        port.scrollLeft = large ? (port.scrollWidth-port.clientWidth)/2 : 0;
        port.scrollTop = large ? (port.scrollHeight-port.clientHeight)/2 : 0;
      }
      function show(n) {
        active = (n + items.length) % items.length;
        const item = items[active];
        const fromGrid = !board.hidden;
        board.hidden = true;
        focus.hidden = false;
        if (!dialog.open) dialog.showModal();
        if (fromGrid || (alt === document.activeElement && !item.twin)) grid.focus({preventScroll:true});
        grid.textContent = '图录';
        count.textContent = item.part + '　' + (active+1) + ' / ' + items.length;
        full.alt = item.alt;
        full.src = item.src;
        setZoom(false);
        get('[data-title]').textContent = item.title;
        get('[data-caption]').textContent = item.caption;
        get('[data-info]').textContent = item.info;
        alt.hidden = !item.twin;
        alt.textContent = item.variant || '另一版';
        focus.lastElementChild.scrollTop = 0;
      }
      this.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const el = event.target.closest('a,button,[data-full]');
        if (!el) return;
        const target = el.closest('[data-plate]');
        if (target && (el.matches('.six-image') || el.hasAttribute('data-variant'))) {
          event.preventDefault();
          show(index(el.hasAttribute('data-variant') ? target.dataset.twin : target.dataset.plate));
        } else if (el.matches('[data-index]')) showGrid();
        else if (el === grid) board.hidden ? showGrid() : show(active);
        else if (el.matches('[data-close]')) dialog.close();
        else if (el.matches('[data-pick]')) show(Number(el.dataset.pick));
        else if (el.matches('[data-prev]')) show(active-1);
        else if (el.matches('[data-next]')) show(active+1);
        else if (el === alt) show(index(items[active].twin));
        else if (el === zoom || el === full) setZoom(!port.classList.contains('big'));
      }, {signal});
      dialog.addEventListener('keydown', event => {
        if (board.hidden && !port.classList.contains('big') && ['ArrowRight','ArrowLeft'].includes(event.key)) {
          event.preventDefault();
          show(active + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }, {signal});
      let start;
      port.addEventListener('touchstart', e => {start = e.touches.length === 1 ? e.touches[0] : null}, {signal,passive:true});
      port.addEventListener('touchend', e => {
        if (!start || port.classList.contains('big') || e.touches.length || window.visualViewport?.scale > 1) return;
        const dx=e.changedTouches[0].clientX-start.clientX;
        const dy=e.changedTouches[0].clientY-start.clientY;
        if (Math.abs(dx) > Math.max(55, Math.abs(dy)*1.7)) show(active + (dx<0 ? 1 : -1));
        start = null;
      }, {signal,passive:true});
      const chapters = [...this.querySelectorAll('.six-chapter')];
      const rail = get('.six-links');
      let current;
      function track() {
        const next = chapters.filter(ch => ch.getBoundingClientRect().top < Math.min(190, window.innerHeight / 3)).at(-1);
        if (next === current) return;
        current = next;
        rail.querySelector('[aria-current]')?.removeAttribute('aria-current');
        if (!current) return;
        const link = rail.querySelector('[href="#'+current.id+'"]');
        link.setAttribute('aria-current','location');
        const x=link.getBoundingClientRect().left-rail.getBoundingClientRect().left;
        if (x < 0 || x+link.offsetWidth > rail.clientWidth)
          rail.scrollLeft += x + (link.offsetWidth-rail.clientWidth)/2;
      }
      track();
      window.addEventListener('scroll', track, {signal,passive:true});
      window.addEventListener('resize', track, {signal,passive:true});
    }
    disconnectedCallback() {
      this.session?.abort();
      this.session = null;
    }
  });
}
