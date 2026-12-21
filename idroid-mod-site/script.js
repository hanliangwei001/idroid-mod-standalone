(() => {
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  const closeMenu = () => {
    if (!links) return;
    links.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  };
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  window.addEventListener('scroll', () => nav?.classList.toggle('scrolled', window.scrollY > 12), { passive: true });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  }

  // Instant press feedback, released on pointer up/cancel/leave.
  const press = new Set();
  const releaseAll = () => {
    press.forEach(el => el.classList.remove('pressing'));
    press.clear();
  };
  document.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('.btn');
    if (!target) return;
    target.classList.add('pressing');
    press.add(target);
  });
  document.addEventListener('pointerup', releaseAll);
  document.addEventListener('pointercancel', releaseAll);
  window.addEventListener('blur', releaseAll);

  const updateButton = document.getElementById('checkUpdate');
  const updateStatus = document.getElementById('updateStatus');
  const checkOnlineUpdate = async () => {
    if (!updateButton || !updateStatus) return;
    updateButton.disabled = true;
    updateStatus.className = '';
    updateStatus.textContent = '正在连接更新服务器…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('https://idroidmod.pgrm.top/update', { cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const version = String(data.version || '未知');
      const notes = data.notes_zh || data.notes_en || data.notes || '';
      updateStatus.className = 'ok';
      updateStatus.textContent = `最新版本：v${version}${notes ? ' · ' + notes : ''}`;
      if (data.download) {
        const link = document.createElement('a');
        link.href = data.download;
        link.textContent = '直接下载最新版';
        link.className = 'update-link';
        link.target = '_blank';
        link.rel = 'noreferrer';
        updateStatus.append(' · ', link);
      }
    } catch (e) {
      updateStatus.className = 'err';
      updateStatus.textContent = '更新服务器暂时无法访问，请直接下载本页 APK。';
    } finally {
      clearTimeout(timer);
      updateButton.disabled = false;
    }
  };
  updateButton?.addEventListener('click', checkOnlineUpdate);

  // If opened over HTTP(S), show the live version as soon as the page is ready.
  if (location.protocol.startsWith('http')) checkOnlineUpdate();

  // Copy QQ group numbers on tap/click.
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy') || '';
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
        else {
          const ta = document.createElement('textarea');
          ta.value = value; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        }
        const old = btn.textContent;
        btn.textContent = '已复制 ✓'; btn.classList.add('done');
        setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1600);
      } catch {
        btn.textContent = '请手动复制';
      }
    });
  });
})();
