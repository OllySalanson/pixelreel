// The check every release ends with visits the site in old engines that know more than the iPhones they stand for
// (scripts/iphone-lacks.mjs): what those phones never had is taken away first, by MDN's table. These hold the reading of that table and the taking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { had, iphoneLacks, takeAway } from '../scripts/iphone-lacks.mjs';

const since = (version_added, more = {}) => ({ __compat: { support: { safari_ios: { version_added, ...more } } } });

test('an iPhone has what its Safari learned by then, and not what it learned later, never, or only under another name', () => {
  assert.equal(had({ version_added: '15.4' }, '15.4'), true);
  assert.equal(had({ version_added: '16' }, '15.4'), false);
  assert.equal(had({ version_added: '9' }, '15.4'), true, 'read as numbers, not as words');
  assert.equal(had({ version_added: '15.10' }, '15.4'), false, 'the tenth after the fourth');
  assert.equal(had({ version_added: '≤13.4' }, '15.4'), true);
  assert.equal(had({ version_added: false }, '18.0'), false);
  assert.equal(had({ version_added: 'preview' }, '18.0'), false);
  assert.equal(had({ version_added: '12', flags: [{}] }, '15.4'), false, 'behind a switch nobody turns on');
  assert.equal(had({ version_added: '10', version_removed: '15' }, '15.4'), false);
  assert.equal(had([{ version_added: '17' }, { version_added: '12', prefix: 'webkit' }], '15.4'), false);
  assert.equal(had([{ version_added: '17' }, { version_added: '12', prefix: 'webkit' }], '17.4'), true);
  assert.equal(had({ version_added: null }, '15.4'), true, 'where the table does not know, nothing is taken');
  assert.equal(had(undefined, '15.4'), true);
});

test('what it lacks is taken from the page, and nothing else is', () => {
  const table = {
    api: {
      AbortSignal: { ...since('11.3'), timeout_static: since('16'), aborted: since('11.3') },
      Element: { ...since('1'), requestFullscreen: since(false), beforematch_event: since(false), closest: since('9') },
      Notification: { ...since(false), permission_static: since(false) },
      Window: { ...since('1'), requestIdleCallback: since(false), fetch: since('10.3') }
    },
    javascript: { builtins: { Array: { ...since('1'), Array: since('99'), toSorted: since('16'), at: since('15.4') }, Object: { ...since('1'), groupBy: since('17.4'), keys: since('5') } } }
  };
  const page = () => ({
    AbortSignal: class { static timeout() {} get aborted() { return false; } },
    Element: Object.assign(class { requestFullscreen() {} closest() {} }),
    Notification: class {}, Window: class {}, Array: class { toSorted() {} at() {} }, Object: class { static groupBy() {} static keys() {} },
    requestIdleCallback() {}, fetch() {}
  });
  const old = page();
  Object.defineProperty(old.Element.prototype, 'onbeforematch', { value: null, configurable: true });
  assert.equal(takeAway(iphoneLacks(table, '15.4'), old), 7);
  assert.equal(old.AbortSignal.timeout, undefined);
  assert.equal(old.Element.prototype.requestFullscreen, undefined);
  assert.equal('onbeforematch' in old.Element.prototype, false);
  assert.equal('Notification' in old, false);
  assert.equal('requestIdleCallback' in old, false);
  assert.equal(old.Array.prototype.toSorted, undefined);
  assert.equal(old.Object.groupBy, undefined);
  for (const left of [old.fetch, old.Element.prototype.closest, old.Array.prototype.at, old.Object.keys]) assert.equal(typeof left, 'function');
  assert.equal('aborted' in old.AbortSignal.prototype, true);

  const newer = page();
  takeAway(iphoneLacks(table, '17.4'), newer);
  for (const learned of [newer.AbortSignal.timeout, newer.Array.prototype.toSorted, newer.Object.groupBy]) assert.equal(typeof learned, 'function');
  assert.equal(newer.Element.prototype.requestFullscreen, undefined, 'never on an iPhone');
});

test('a browser that lets go of nothing, or has none of it, is left as it was', () => {
  const held = Object.defineProperty({}, 'Notification', { value: 1, configurable: false });
  assert.equal(takeAway([['Notification'], ['Nothing'], ['Nothing', 'at_all'], ['Nothing', 'said_static'], ['Nothing', 'heard_event']], held), 0);
  assert.equal(held.Notification, 1);
});
