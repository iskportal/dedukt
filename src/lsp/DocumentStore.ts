import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { OpenDocument } from './OpenDocument.ts';

/**
 * Manages open `.dk` editor documents, `file://` URI conversion, and unsaved
 * buffer overlays for cross-file checking via `ModuleLoader`.
 */
export class DocumentStore {
  private readonly docs = new Map<string, OpenDocument>();

  /** Converts a `file://` URI into an absolute filesystem path, or `null` for non-file URIs. */
  static uriToPath(uri: string): string | null {
    if (!uri.startsWith('file://')) return null;
    try {
      return resolve(fileURLToPath(uri));
    } catch {
      return null;
    }
  }

  /** Converts an absolute filesystem path into a canonical `file://` URI. */
  static pathToUri(filePath: string): string {
    return pathToFileURL(resolve(filePath)).href;
  }

  /** Opens or replaces a document in the store. */
  open(uri: string, languageId: string, version: number, text: string): OpenDocument {
    const doc: OpenDocument = {
      uri,
      filePath: DocumentStore.uriToPath(uri),
      languageId,
      version,
      text,
    };
    this.docs.set(uri, doc);
    return doc;
  }

  /** Updates an open document's full text and version. */
  update(uri: string, version: number, text: string): OpenDocument {
    const existing = this.docs.get(uri);
    const doc: OpenDocument = {
      uri,
      filePath: existing?.filePath ?? DocumentStore.uriToPath(uri),
      languageId: existing?.languageId ?? 'dedukt',
      version,
      text,
    };
    this.docs.set(uri, doc);
    return doc;
  }

  /** Closes and removes a document from the store. */
  close(uri: string): boolean {
    return this.docs.delete(uri);
  }

  /** Retrieves an open document by URI. */
  get(uri: string): OpenDocument | undefined {
    return this.docs.get(uri);
  }

  /** Returns all currently open documents. */
  list(): readonly OpenDocument[] {
    return [...this.docs.values()];
  }

  /**
   * Builds a path-keyed overlay map of all open `file://` buffers so
   * `DeduktEngine.checkProject` sees unsaved edits across imported files.
   */
  getOverlays(): Map<string, string> {
    const overlays = new Map<string, string>();
    for (const doc of this.docs.values()) {
      if (doc.filePath !== null) {
        overlays.set(doc.filePath, doc.text);
      }
    }
    return overlays;
  }
}
