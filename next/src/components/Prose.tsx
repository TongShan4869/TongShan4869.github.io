import Markdoc, { type Node, type RenderableTreeNode, type Tag } from "@markdoc/markdoc";

export default function Prose({ node }: { node: unknown }) {
  const tree = Markdoc.transform(node as Node) as Tag, parts: RenderableTreeNode[] = tree.children ?? [tree];
  return <div className="prose" dangerouslySetInnerHTML={{ __html: Markdoc.renderers.html(parts) }} />;
}
