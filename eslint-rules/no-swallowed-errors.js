/**
 * Every `catch` block and promise `.catch()` handler must use its error (log it, report it,
 * rethrow it or pass it on) or carry an `// ignored: <reason>` comment inside the block.
 * ESLint's `no-empty` is not enough: it accepts a block that only contains a comment.
 * See "Always handle a catch block" in docs/coding-styles.md.
 */
const MARKER = /^\s*ignored:(.*)$/;

/** Nodes that own their own errors, so a marker inside them is theirs, not the enclosing handler's. */
const NESTED_HANDLERS = new Set(['CatchClause', 'FunctionExpression', 'ArrowFunctionExpression', 'FunctionDeclaration']);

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
     * True when `comment` belongs to `owner` itself, not to a nested function or catch inside it,
     * whose marker must not exempt the enclosing handler.
     * @param {import('estree').Comment} comment
     * @param {Node} owner
     */
    const ownedBy = (comment, owner) => {
      /** @type {any} */
      let node = sourceCode.getNodeByRangeIndex(/** @type {[number, number]} */ (comment.range)[0]);
      while (node && node !== owner) {
        if (NESTED_HANDLERS.has(node.type)) return false;
        node = node.parent;
      }
      return node === owner;
    };

    /**
     * 'ok' when a marker with a reason belongs to `owner`, 'empty' for a bare marker, null otherwise.
     * @param {Node} owner the catch clause or the .catch() handler function
     * @param {Node} body where its comments live
     */
    const marker = (owner, body) => {
      for (const comment of sourceCode.getCommentsInside(body)) {
        const match = MARKER.exec(comment.value);
        if (match && ownedBy(comment, owner)) return match[1].trim() ? 'ok' : 'empty';
      }
      return null;
    };

    /**
     * Only reads count: `error = null` overwrites the error without handling it.
     * @param {Node} declaringNode
     */
    const errorIsUsed = (declaringNode) =>
      sourceCode.getDeclaredVariables(declaringNode).some((variable) => variable.references.some((ref) => ref.isRead()));

    /**
     * @param {Node} owner
     * @param {Node} body
     * @param {boolean} errorIsUsedHere
     */
    const check = (owner, body, errorIsUsedHere) => {
      if (errorIsUsedHere) return;
      const found = marker(owner, body);
      if (found === 'ok') return;
      context.report({ node: owner, messageId: found === 'empty' ? 'noReason' : 'unused' });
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
