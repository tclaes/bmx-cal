import { describe, it } from 'vitest';
import { RuleTester } from 'eslint';
import { noSwallowedErrorsRule } from '../../eslint-rules/no-swallowed-errors.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { ecmaVersion: 2022, sourceType: 'module' } });

ruleTester.run('no-swallowed-errors', noSwallowedErrorsRule, {
  valid: [
    // Logs it
    "try { save(); } catch (error) { console.warn('[x] Could not save.', error); }",
    // Rethrows or passes it on
    'try { save(); } catch (error) { throw error; }',
    "try { parse(); } catch (error) { reject(new Error('Failed', { cause: error })); }",
    // Destructured error that is used
    'try { save(); } catch ({ message }) { report(message); }',
    // Marked with a reason, with or without a binding
    'function f() { try { save(); } catch {\n  // ignored: storage is optional here\n  return null;\n} }',
    'try { save(); } catch (error) { /* ignored: the caller retries */ }',
    // .catch() handlers
    "p.catch((error) => console.warn('[x] Failed.', error));",
    'p.catch(function (error) { throw error; });',
    'p.catch(() => /* ignored: the try below reports it */ undefined);',
    'p.catch(() => {\n  // ignored: best effort\n});',
    // A named handler receives the error
    'p.catch(handleError);',
    'p.catch(console.error);',
    // Not a promise catch
    'obj.catch;',
    'obj["catch"](() => {});',
  ],
  invalid: [
    { code: 'try { save(); } catch {}', errors: [{ messageId: 'unused' }] },
    { code: 'try { save(); } catch (error) {}', errors: [{ messageId: 'unused' }] },
    // A comment without the marker is not enough (ESLint's no-empty accepts this)
    { code: 'try { save(); } catch {\n  // ignore\n}', errors: [{ messageId: 'unused' }] },
    { code: 'function f() { try { save(); } catch (error) {\n  return null;\n} }', errors: [{ messageId: 'unused' }] },
    // A marker needs a reason
    { code: 'try { save(); } catch {\n  // ignored:\n}', errors: [{ messageId: 'noReason' }] },
    { code: 'p.catch(() => {});', errors: [{ messageId: 'unused' }] },
    { code: 'p.catch(() => undefined);', errors: [{ messageId: 'unused' }] },
    { code: 'p.catch((error) => null);', errors: [{ messageId: 'unused' }] },
    { code: 'p.catch(function () { return null; });', errors: [{ messageId: 'unused' }] },
  ],
});
