interface BaseNode {
  /**
   * Resolved url for dev server call.
   * To use only for dev server
   */
  devSlug: string;
  /**
   * Resolved out file path for build.
   */
  outputFilePath: string;
  /**
   * Raw or converted content
   */
  content: string | Uint8Array<ArrayBufferLike>;
  /**
   * Mime type of content
   */
  mimeType: string;
}
/**
 * Source(converted HTML) Node, that come from `site.sourceDir`
 */
interface SourceNode extends BaseNode {
  /**
   * Type of node , that easy to call when visit tree.
   */
  type: "source";
  url: string;
}
