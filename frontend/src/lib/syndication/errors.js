/**
 * Raised when a post contains something the syndication pipeline can't
 * render portably. `file` names the post, `construct` the offending tag or
 * component, and `line` (when known) the 1-based line in the original file.
 */
export class SyndicationError extends Error {
  /**
   * @param {string} file
   * @param {string} construct
   * @param {{ line?: number, reason?: string }} [details]
   */
  constructor(file, construct, { line, reason } = {}) {
    const where = line ? `${file}:${line}` : file;
    super(`${where}: ${reason ?? 'unsupported construct'} ${construct}`);
    this.name = 'SyndicationError';
    this.file = file;
    this.construct = construct;
    this.line = line;
  }
}
