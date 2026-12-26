/** In-memory representation of an open `.dk` document managed by `DocumentStore`. */
export interface OpenDocument {
  readonly uri: string;
  readonly filePath: string | null;
  readonly languageId: string;
  readonly version: number;
  readonly text: string;
}
