'use strict';
// Runs after content registration, before the atlas. Only display fields change.
FEATURES.push({
  name: 'blockhaven_locale_vi',
  textures() {
    for (const block of BLOCKS) block.zh = BH_VI_BLOCKS[block.name] || BH_I18N.t(block.zh);
    for (const [id, item] of Object.entries(ITEMS)) item.zh = BH_VI_ITEMS[id] || BH_I18N.t(item.zh);
    for (const table of [MOB_DEFS, EFFECTS, ENCHANTS, BIOMES, DIM_INFO]) {
      for (const entry of Object.values(table)) {
        if (entry.zh) entry.zh = BH_I18N.t(entry.zh);
      }
    }
  },
});
