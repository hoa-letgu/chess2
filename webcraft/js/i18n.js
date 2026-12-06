'use strict';
// Presentation-only adapter. Never translates interpolated player/world data.
const BH_I18N = Object.freeze({
  language: 'vi',
  t(source) {
    return Object.hasOwn(BH_VI, source) ? BH_VI[source] : typeof BH_STORAGE_VI !== 'undefined' && Object.hasOwn(BH_STORAGE_VI, source) ? BH_STORAGE_VI[source] : typeof BH_IMPORT_VI !== 'undefined' && Object.hasOwn(BH_IMPORT_VI,source) ? BH_IMPORT_VI[source] : source;
  },
  format(source, values) {
    return this.t(source).replace(/\$\{(\d+)\}/g, (_, index) => String(values[Number(index)]));
  },
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = BH_I18N.language;
  for (const element of document.querySelectorAll('[data-bh-i18n]')) {
    element.textContent = BH_I18N.t(element.dataset.bhI18n);
  }
  for (const [id, key] of Object.entries({ hearts: 'health', food: 'food', armor: 'armor', air: 'oxygen', xpbar: 'experience', minimap: '小地图', bigmapcv: '地图' })) {
    const element = document.getElementById(id);
    if (element) {
      element.setAttribute('aria-label', BH_I18N.t(key));
      element.title = BH_I18N.t(key);
    }
  }
}
