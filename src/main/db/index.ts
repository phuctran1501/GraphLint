export { MongoDatabaseManager, resolveDatabaseName, type MongoDatabaseOptions } from './client';
export {
  COLLECTION_NAMES,
  COLLECTION_VALIDATORS,
  SCHEMA_VERSION,
  toSnapshotListItem,
  toWorkspaceDoc,
  type CollectionName,
  type LintRuleMongoDoc,
  type SnapshotGraphMongoDoc,
  type SnapshotMongoDoc,
  type WorkspaceMongoDoc
} from './collections';
export {
  buildDbConnectionMessage,
  DatabaseConnectionError,
  isMongoConnectionError,
  redactMongoCredentialsInText,
  sanitizeMongoUri,
  toDbConnectionIpcError
} from './errors';
export { ensureIndexes, REQUIRED_INDEX_NAMES } from './indexes';
