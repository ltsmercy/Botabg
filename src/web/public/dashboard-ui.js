(() => {
  const body = document.body;
  const layout = document.querySelector('[data-layout]');
  const sidebarToggle = document.querySelector('[data-sidebar-toggle]');
  const sidebarCollapse = document.querySelector('[data-sidebar-collapse]');
  const sidebarClose = document.querySelector('[data-sidebar-close]');
  const accountTrigger = document.querySelector('[data-account-trigger]');
  const accountDropdown = document.querySelector('[data-account-dropdown]');
  const accountMenu = document.querySelector('[data-account-menu]');
  const settingsLink = document.querySelector('[data-settings-link]');
  const settingsArea = document.querySelector('#settings');
  const statsArea = document.querySelector('.server-overview');
  const statsGrid = document.querySelector('.stats-grid');
  const serverMeta = document.querySelector('.server-meta');
  const settingsIndicator = document.querySelector('[data-settings-indicator]');
  const setSettingsActive = (active) => settingsIndicator?.classList.toggle('is-active', active);

  const setAccountOpen = (open) => {
    if (!accountDropdown || !accountTrigger) return;
    const shouldOpen = Boolean(open) && !accountTrigger.disabled;
    accountDropdown.hidden = !shouldOpen;
    accountTrigger.setAttribute('aria-expanded', String(shouldOpen));
    accountTrigger.setAttribute('aria-label', shouldOpen ? (document.documentElement.lang === 'en' ? 'Close account options' : document.documentElement.lang === 'it' ? 'Chiudi opzioni account' : 'Cerrar opciones de cuenta') : (document.documentElement.lang === 'en' ? 'Open account options' : document.documentElement.lang === 'it' ? 'Apri opzioni account' : 'Abrir opciones de cuenta'));
    accountMenu?.classList.toggle('is-open', shouldOpen);
  };
  accountTrigger?.addEventListener('click', (event) => {
    event.stopPropagation();
    // The account menu and mobile navigation are mutually exclusive.
    if (layout?.classList.contains('mobile-sidebar-open')) { setAccountOpen(false); return; }
    setAccountOpen(accountDropdown.hidden);
  });
  accountDropdown?.addEventListener('click', (event) => event.stopPropagation());
  accountDropdown?.querySelectorAll('a,button').forEach(item => item.addEventListener('keydown', event => { if (event.key === 'Escape') { setAccountOpen(false); accountTrigger?.focus(); } }));
  document.addEventListener('click', (event) => {
    if (accountMenu && !accountMenu.contains(event.target)) setAccountOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setAccountOpen(false);
      layout?.classList.remove('mobile-sidebar-open');
    }
  });
  settingsLink?.addEventListener('click', (event) => {
    event.preventDefault();
    setAccountOpen(false);
    if (settingsArea) settingsArea.hidden = false;
    setSettingsActive(true);
    [statsArea, statsGrid, serverMeta].forEach(node => { if (node) node.hidden = true; });
    document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', '#settings');
  });
  if (location.hash === '#settings' && settingsArea) {
    settingsArea.hidden = false;
    setSettingsActive(true);
    [statsArea, statsGrid, serverMeta].forEach(node => { if (node) node.hidden = true; });
  }
  document.querySelector('[data-page-home]')?.addEventListener('click', (event) => {
    event.preventDefault();
    if (settingsArea) settingsArea.hidden = true;
    setSettingsActive(false);
    [statsArea, statsGrid, serverMeta].forEach(node => { if (node) node.hidden = false; });
    history.replaceState(null, '', '#overview');
    setMobileOpen(false);
    document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelector('.brand-lockup')?.addEventListener('click', () => {
    if (settingsArea) settingsArea.hidden = true;
    setSettingsActive(false);
    [statsArea, statsGrid, serverMeta].forEach(node => { if (node) node.hidden = false; });
  });

  const setMobileOpen = (open) => {
    if (open) setAccountOpen(false);
    layout?.classList.toggle('mobile-sidebar-open', open);
    sidebarToggle?.setAttribute('aria-expanded', String(open));
    if (accountTrigger) accountTrigger.disabled = Boolean(open);
  };
  sidebarToggle?.addEventListener('click', () => setMobileOpen(!layout.classList.contains('mobile-sidebar-open')));
  sidebarClose?.addEventListener('click', () => setMobileOpen(false));
  document.querySelectorAll('.sidebar .side-link[href^="#"]').forEach(link => {
    link.addEventListener('click', () => setMobileOpen(false));
  });

  const savedCollapsed = localStorage.getItem('abg-sidebar-collapsed') === 'true';
  if (savedCollapsed) body.classList.add('sidebar-collapsed');
  const updateCollapseButton = () => {
    if (!sidebarCollapse) return;
    const collapsed = body.classList.contains('sidebar-collapsed');
    const mobile = window.matchMedia('(max-width: 850px)').matches;
    sidebarCollapse.textContent = mobile ? '×' : (collapsed ? '›' : '‹');
    const lang = document.documentElement.lang;
    const labels = lang === 'en' ? ['Close navigation','Expand menu','Collapse menu'] : lang === 'it' ? ['Chiudi navigazione','Espandi menu','Comprimi menu'] : ['Cerrar navegación','Expandir menú','Contraer menú'];
    sidebarCollapse.setAttribute('aria-label', mobile ? labels[0] : (collapsed ? labels[1] : labels[2]));
    sidebarCollapse.title = mobile ? labels[0] : (collapsed ? labels[1] : labels[2]);
  };
  sidebarCollapse?.addEventListener('click', () => {
    if (window.matchMedia('(max-width: 850px)').matches) {
      setMobileOpen(false);
      return;
    }
    body.classList.toggle('sidebar-collapsed');
    localStorage.setItem('abg-sidebar-collapsed', String(body.classList.contains('sidebar-collapsed')));
    updateCollapseButton();
  });
  updateCollapseButton();
  window.addEventListener('resize', updateCollapseButton);
})();
