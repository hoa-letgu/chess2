'use strict';
(() => {
  const t = source => BH_I18N.t(source);
  const title = UI.prototype.showTitle, worlds = UI.prototype.showWorlds, load = Game.prototype.loadWorld;
  const notice = (ui, text) => {
    let element = document.getElementById('bh-storage-notice');
    if (!element) { element = document.createElement('p'); element.id = 'bh-storage-notice'; element.setAttribute('role', 'alert'); ui.el.menu.append(element); }
    element.textContent = text;
  };
  const button = (id, key) => `<button class="mcbtn" id="${id}">${esc(t(key))}</button>`;
  UI.prototype.showTitle = function () {
    title.call(this);
    const target = this.el.menu.querySelector('.titlebtns');
    target.insertAdjacentHTML('beforeend', button('bh-account', 'storage.account') + `<p class="mchint">${esc(t('storage.source'))}${esc(t(BHStorage.mode === 'cloud' ? 'storage.cloud' : 'storage.local'))}</p>`);
    document.getElementById('bh-account').onclick = () => this.showStorageAccount();
  };
  UI.prototype.showStorageAccount = function () {
    const user = BHStorage.user;
    this.menu(this.screenBox(t('storage.account'), (user ? `<p>${esc(t('storage.loggedIn'))}${esc(user.username)}</p>` : `<label class="mclabel">${esc(t('storage.username'))}<input id="bh-username" autocomplete="username" maxlength="32"></label><label class="mclabel">${esc(t('storage.password'))}<input id="bh-password" type="password" autocomplete="current-password" minlength="8" maxlength="128"></label>${this.row(this.hbtn('bh-login', t('storage.login')), this.hbtn('bh-register', t('storage.register')))}`) + `<p class="mchint">${esc(t('storage.localHint'))}</p>` + button('bh-local', 'storage.local') + button('bh-cloud', 'storage.cloud') + (user ? button('bh-logout', 'storage.logout') + button('bh-retry', 'storage.retry') : '') + button('bh-back', 'storage.back'), 'wide'));
    const attempt = fn => async () => { try { await fn(); } catch (error) { notice(this, error.message); } };
    for (const action of ['login', 'register']) {
      const element = document.getElementById('bh-' + action);
      if (element) element.onclick = attempt(async () => {
        if (!(typeof BHPlatform!=='undefined'&&BHPlatform.native)&&!/^https?:$/.test(location.protocol)) throw Error(t('storage.needServer'));
        await BHStorage.auth(action, document.getElementById('bh-username').value, document.getElementById('bh-password').value);
        this.showStorageAccount();
      });
    }
    document.getElementById('bh-local').onclick = () => { BHStorage.mode = 'local'; this.showWorlds(); };
    document.getElementById('bh-cloud').onclick = attempt(async () => { if (!BHStorage.user) throw Error(t('storage.loginFirst')); BHStorage.mode = 'cloud'; await this.showWorlds(); });
    document.getElementById('bh-back').onclick = () => this.showTitle();
    if (user) {
      document.getElementById('bh-retry').onclick = attempt(async () => {
        for (const h of await BHCache.heads(user.id)) if (h.pending) await BHStorage.cloud.commit(h.id);
        notice(this, document.getElementById('bh-save-status').textContent);
      });
      document.getElementById('bh-logout').onclick = attempt(async () => {
        const res = await fetch('/api/arena/auth/logout', { method: 'POST', credentials: 'same-origin', headers: { 'X-Arena-Request': '1' } });
        if (!res.ok) throw Error(t('storage.offline'));
        BHStorage.user = BHStorage.cloud = null; BHStorage.mode = 'local'; this.showStorageAccount();
      });
    }
  };
  UI.prototype.showWorlds = async function () {
    try {
      await worlds.call(this);
      const cloud = BHStorage.mode === 'cloud';
      this.el.menu.querySelector('.mcscreen').insertAdjacentHTML('beforeend', `<p class="mchint">${esc(t(cloud ? 'storage.cloudHint' : 'storage.legacy'))}</p>` + (BHStorage.user ? (cloud ? this.row(this.hbtn('bh-backup', t('storage.backup')), this.hbtn('bh-backups', t('storage.backups'))) + button('bh-cache', 'storage.copyCache') + button('bh-server', 'storage.useServer') : button('bh-upload', 'storage.upload')) : '') + button('bh-account', 'storage.account'));
      document.getElementById('bh-account').onclick = () => this.showStorageAccount();
      const selected = () => { if (!this.selWorld) throw Error(t('storage.choose')); return this.selWorld; };
      const action = (id, fn, success) => {
        const element = document.getElementById(id);
        if (element) element.onclick = async () => {
          element.disabled = true;
          try { await fn(); await this.showWorlds(); if (success) notice(this, t(success)); }
          catch (error) { notice(this, error.message); element.disabled = false; }
        };
      };
      action('bh-upload', () => BHStorage.cloud.uploadLocal(selected()), 'storage.uploaded');
      action('bh-cache', () => BHStorage.cloud.copyLocal(selected()), 'storage.copied');
      action('bh-server', () => BHStorage.cloud.useServer(selected()), 'storage.serverReady');
      action('bh-backup', () => BHStorage.cloud.api('/worlds/' + selected() + '/backups', {}), 'storage.backedUp');
      const backups = document.getElementById('bh-backups');
      if (backups) backups.onclick = async () => { try { await this.showStorageBackups(selected()); } catch (error) { notice(this, error.message); } };
      if (cloud) { const del = document.getElementById('w-del'); del.disabled = true; del.title = t('storage.noDelete'); }
    } catch (error) { this.showStorageAccount(); notice(this, error.message); }
  };
  UI.prototype.showStorageBackups = async function (id) {
    const { backups } = await BHStorage.cloud.api('/worlds/' + id + '/backups');
    this.menu(this.screenBox(t('storage.backups'), (backups.length ? backups.map(b => `<p>${esc(new Date(b.created).toLocaleString('vi-VN'))} · r${b.revision}</p><button class="mcbtn" data-bh-restore="${esc(b.id)}">${esc(t('storage.restore'))}</button>`).join('') : `<p>${esc(t('storage.noBackups'))}</p>`) + button('bh-back', 'storage.back'), 'wide'));
    document.getElementById('bh-back').onclick = () => this.showWorlds();
    this.el.menu.querySelectorAll('[data-bh-restore]').forEach(element => { element.onclick = async () => {
      element.disabled = true;
      try { await BHStorage.cloud.api('/backups/' + element.dataset.bhRestore + '/restore', {}); await this.showWorlds(); notice(this, t('storage.restored')); }
      catch (error) { notice(this, error.message); element.disabled = false; }
    }; });
  };
  Game.prototype.loadWorld = async function (id) {
    try { return await load.call(this, id); }
    catch (error) { this.state = 'title'; await this.ui.showWorlds(); notice(this.ui, error.message); }
  };
  const status = document.createElement('div'); status.id = 'bh-save-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); document.body.append(status);
  window.addEventListener('load', () => { void BHStorage.session().then(() => { if (game.state === 'title' && game.ui.el) game.ui.showTitle(); }); });
})();
