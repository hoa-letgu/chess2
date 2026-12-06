import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import ts from '../../ui_chess/node_modules/typescript/lib/typescript.js';

const context = vm.createContext({});
for (const file of ['js/locales/vi.js', 'js/i18n.js']) vm.runInContext(readFileSync(`webcraft/${file}`, 'utf8'), context);
const dict = context.BH_VI;
const baseline = JSON.parse(readFileSync('qa/webcraft/original-registry.json', 'utf8'));
const han = /[\u3400-\u9fff]/;
const placeholders = s => [...s.matchAll(/\$\{(\d+)\}/g)].map(m => m[1]).sort();

test('every original display candidate has Vietnamese text and preserves all interpolations', () => {
  const sources = JSON.parse(readFileSync('qa/webcraft/strings-source.json', 'utf8'));
  assert.equal(sources.length, 865);
  for (const source of sources) {
    assert.ok(Object.hasOwn(dict, source), `Missing: ${source}`);
    assert.ok(!han.test(dict[source]), `Untranslated: ${source}`);
    assert.deepEqual(placeholders(dict[source]), placeholders(source), source);
  }
});

test('formatter preserves user names, markup escaping and replacement-like characters', () => {
  context.userValue = '世界 <b>Việt</b> $& ${1}';
  assert.equal(vm.runInContext('BH_I18N.format("种子: ${0}", [userValue])', context), 'Hạt giống: 世界 <b>Việt</b> $& ${1}');
  assert.equal(vm.runInContext('BH_I18N.t("unregistered_id")', context), 'unregistered_id');
});

test('Vietnamese catalog covers exactly the original block and item keys', () => {
  assert.deepEqual(Object.keys(context.BH_VI_BLOCKS).sort(), baseline.blocks.map(b => b.name).sort());
  assert.deepEqual(Object.keys(context.BH_VI_ITEMS).sort(), Object.keys(baseline.items).sort());
  for (const name of [...Object.values(context.BH_VI_BLOCKS), ...Object.values(context.BH_VI_ITEMS)]) {
    assert.ok(name && !han.test(name), name);
  }
  assert.equal(context.BH_VI_ITEMS.wooden_pickaxe, 'Cuốc chim gỗ');
});

test('terrain, meshing, collision-independent registries and license files remain byte-identical to upstream', () => {
  for (const file of ['js/world.js', 'js/mesher.js', 'js/blocks.js', 'js/effects.js', 'js/recipes.js', 'LICENSE', 'assets/CREDITS.md', 'three.min.js']) {
    const original = execFileSync('git', ['-C', 'webcraft', 'show', `HEAD:${file}`], { maxBuffer: 8 * 1024 * 1024 });
    // Git on Windows checks out CRLF; compare without line-ending conversion.
    assert.equal(readFileSync(`webcraft/${file}`, 'utf8').replace(/\r\n/g, '\n'), original.toString('utf8').replace(/\r\n/g, '\n'), file);
  }
});

test('all localized source calls reference a catalog entry; IDs and save schema are untouched', () => {
  let calls = 0;
  for (const file of readdirSync('webcraft/js').filter(f => f.endsWith('.js') && !['i18n.js', 'locale-labels.js'].includes(f))) {
    const code = readFileSync(`webcraft/js/${file}`, 'utf8');
    const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    function visit(node) {
      if (ts.isCallExpression(node) && ['BH_I18N.t', 'BH_I18N.format'].includes(node.expression.getText(sf))) {
        const key = node.arguments[0];
        if (ts.isStringLiteral(key)) { assert.ok(Object.hasOwn(dict, key.text), `${file}: ${key.text}`); calls++; }
      }
      ts.forEachChild(node, visit);
    }
    visit(sf);
  }
  assert.ok(calls >= 750);
  const localizedSave = readFileSync('webcraft/js/save.js', 'utf8').replace(/BH_I18N\.t\(("(?:[^"\\]|\\.)*")\)/g, (_, text) => JSON.stringify(JSON.parse(text)));
  let original = execFileSync('git', ['-C', 'webcraft', 'show', 'HEAD:js/save.js'], { encoding: 'utf8' });
  original = original.replace('const SaveDB = {', 'const IndexedDBStorage = {').replace(/      const old[^\n]*\r?\n      for \(const w of old\)[^\n]*\r?\n/, '').replace(/console.warn\(('保存世界失败'|'保存区块失败'), e\);/g, 'console.warn($1, e); throw e;');
  original = original.replace(/const all = await new Promise\(async \(res, rej\) => \{\s*const db = await this.open\(\);/, 'const db = await this.open(); const all = await new Promise((res, rej) => {').replace("console.warn('IndexedDB 不可用', e); return [];", "console.warn('IndexedDB 不可用', e); throw e;");
  const tokens = code => {
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, code); const result = [];
    for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) result.push([kind, scanner.getTokenValue() ?? scanner.getTokenText()]);
    return result;
  };
  assert.deepEqual(tokens(localizedSave), tokens(original));
});

test('gameplay modules differ only by presentation lookups, not algorithms, IDs or numeric constants', () => {
  const structure = code => {
    const sf = ts.createSourceFile('game.js', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    function entry(n) {
      const children = []; ts.forEachChild(n, c => { children.push(entry(c)); });
      return [ts.isNoSubstitutionTemplateLiteral(n) ? ts.SyntaxKind.StringLiteral : n.kind, n.kind !== ts.SyntaxKind.SourceFile && typeof n.text === 'string' ? n.text : null, children];
    }
    return JSON.stringify(entry(sf));
  };
  for (const file of readdirSync('webcraft/js').filter(f => f.endsWith('.js') && !['i18n.js', 'locale-labels.js', 'ui.js', 'save.js'].includes(f))) {
    const code = readFileSync(`webcraft/js/${file}`, 'utf8');
    const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    function restore(root) {
      const edits = [];
      function visit(n) {
        if (ts.isCallExpression(n) && ['BH_I18N.t', 'BH_I18N.format'].includes(n.expression.getText(sf)) && ts.isStringLiteral(n.arguments[0])) {
          const key = n.arguments[0].text;
          const text = n.expression.getText(sf) === 'BH_I18N.t' ? JSON.stringify(key) : '`' + key.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{(\d+)\}/g, (_, i) => '${' + restore(n.arguments[1].elements[Number(i)]) + '}') + '`';
          edits.push({ start: n.getStart(sf), end: n.end, text }); return;
        }
        ts.forEachChild(n, visit);
      }
      visit(root);
      const start = root.getStart(sf); let text = code.slice(start, root.end);
      for (const e of edits.sort((a, b) => b.start - a.start)) text = text.slice(0, e.start - start) + e.text + text.slice(e.end - start);
      return text;
    }
    const original = execFileSync('git', ['-C', 'webcraft', 'show', `HEAD:js/${file}`], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
    let restored = restore(sf);
    if (file === 'main.js') restored = restored.replace(/await SaveDB\.save\(meta, async \(\) => \{\s*for \(const w of Object\.values\(this\.dims\)\) await this\.flushDim\(w, false\);\s*\}\);/, 'await SaveDB.putWorld(meta); for (const w of Object.values(this.dims)) await this.flushDim(w, false);');
    assert.ok(structure(restored) === structure(original), file + ': unexpected non-presentation change');
  }
});
