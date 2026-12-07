/**
 * Every `catch` block and promise `.catch()` handler must use its error (log it, report it,
 * rethrow it or pass it on) or carry an `// ignored: <reason>` comment inside the block.
 * ESLint's `no-empty` is not enough: it accepts a block that only contains a comment.
 * See "Always handle a catch block" in docs/coding-styles.md.
 */
const MARKER = /^\s*ignored:(.*)$/;

/** @typedef {import('estree').Node} Node */

/** @type {import('eslint').Rule.RuleModule} */
export const noSwallowedErrorsRule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow catch blocks and .catch() handlers that silently drop their error' },
    schema: [],
    messages: {
      unused: 'This catch drops its error. Log, report or rethrow it, or add `// ignored: <reason>`.',
      noReason: '`// ignored:` needs a reason, for example `// ignored: storage is optional here`.',
    },
  },

  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode();

    /**
     * 'ok' when a marker with a reason is inside `node`, 'empty' for a bare marker, null otherwise.
     * @param {Node} node
     */
    const marker = (node) => {
      for (const comment of sourceCode.getCommentsInside(node)) {
        const match = MARKER.exec(comment.value);
        if (match) return match[1].trim() ? 'ok' : 'empty';
      }
      return null;
    };

    /** @param {Node} declaringNode */
    const errorIsUsed = (declaringNode) =>
      sourceCode.getDeclaredVariables(declaringNode).some((variable) => variable.references.length > 0);

    /**
     * @param {Node} reportNode
     * @param {Node} body
     * @param {boolean} errorIsUsedHere
     */
    const check = (reportNode, body, errorIsUsedHere) => {
      if (errorIsUsedHere) return;
      const found = marker(body);
      if (found === 'ok') return;
      context.report({ node: reportNode, messageId: found === 'empty' ? 'noReason' : 'unused' });
    };

    return {
      CatchClause(node) {
        check(node, node.body, node.param !== null && errorIsUsed(node));
      },

      CallExpression(node) {
        const { callee } = node;
        const isCatch =
          callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier' && callee.property.name === 'catch';
        const handler = node.arguments[0];
        if (!isCatch || !handler) return;
        if (handler.type !== 'ArrowFunctionExpression' && handler.type !== 'FunctionExpression') return; // a named handler receives the error
        // The whole handler, so `() => /* ignored: <reason> */ undefined` counts too
        check(handler, handler, handler.params.length > 0 && errorIsUsed(handler));
      },
    };
  },
};
