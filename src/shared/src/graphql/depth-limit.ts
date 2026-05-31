import { ValidationContext, GraphQLError, ASTVisitor, FragmentDefinitionNode } from 'graphql';

export const depthLimit = (maxDepth: number): ((context: ValidationContext) => ASTVisitor) => {
  return (context: ValidationContext): ASTVisitor => {
    const fragments: { [key: string]: FragmentDefinitionNode } = {};
    const errors: GraphQLError[] = [];

    // First, gather all fragments in the document
    for (const definition of context.getDocument().definitions) {
      if (definition.kind === 'FragmentDefinition') {
        fragments[definition.name.value] = definition;
      }
    }

    function calculateDepth(node: any, currentDepth: number): number {
      if (!node) return currentDepth;

      if (node.kind === 'Field') {
        if (node.name.value.startsWith('__')) {
          return currentDepth;
        }
        
        const selectionSet = node.selectionSet;
        if (!selectionSet || !selectionSet.selections || selectionSet.selections.length === 0) {
          return currentDepth;
        }

        let maxSubDepth = currentDepth;
        for (const selection of selectionSet.selections) {
          const depth = calculateDepth(selection, currentDepth + 1);
          if (depth > maxSubDepth) {
            maxSubDepth = depth;
          }
        }
        return maxSubDepth;
      }

      if (node.kind === 'FragmentSpread') {
        const fragment = fragments[node.name.value];
        if (!fragment) return currentDepth;
        return calculateDepth(fragment, currentDepth);
      }

      if (node.kind === 'InlineFragment' || node.kind === 'FragmentDefinition') {
        const selectionSet = node.selectionSet;
        if (!selectionSet || !selectionSet.selections || selectionSet.selections.length === 0) {
          return currentDepth;
        }

        let maxSubDepth = currentDepth;
        for (const selection of selectionSet.selections) {
          const depth = calculateDepth(selection, currentDepth);
          if (depth > maxSubDepth) {
            maxSubDepth = depth;
          }
        }
        return maxSubDepth;
      }

      if (node.kind === 'OperationDefinition') {
        const selectionSet = node.selectionSet;
        if (!selectionSet || !selectionSet.selections || selectionSet.selections.length === 0) {
          return currentDepth;
        }

        let maxSubDepth = currentDepth;
        for (const selection of selectionSet.selections) {
          const depth = calculateDepth(selection, currentDepth);
          if (depth > maxSubDepth) {
            maxSubDepth = depth;
          }
        }
        return maxSubDepth;
      }

      return currentDepth;
    }

    const visitor: ASTVisitor = {
      OperationDefinition(node) {
        const depth = calculateDepth(node, 0);
        if (depth > maxDepth) {
          context.reportError(
            new GraphQLError(`Query depth of ${depth} exceeds maximum allowed depth of ${maxDepth}`),
          );
        }
      },
    };

    return visitor;
  };
};
