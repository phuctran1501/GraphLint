import type { ObjectId } from 'mongodb';
import type {
  CircularDependency,
  GraphEdge,
  GraphNode,
  ParseErrorItem,
  RuleSeverity,
  RuleViolation,
  SnapshotListItem,
  SnapshotSummary,
  WorkspaceDoc
} from '@shared/types';

// Phiên bản cấu trúc document hiện tại cho giai đoạn MVP
export const SCHEMA_VERSION = 1;

// Tên chuẩn của bốn collection trong cơ sở dữ liệu GraphLint
export const COLLECTION_NAMES = {
  WORKSPACES: 'workspaces',
  LINT_RULES: 'lint_rules',
  SNAPSHOTS: 'snapshots',
  SNAPSHOT_GRAPHS: 'snapshot_graphs'
} as const;

export type CollectionName = (typeof COLLECTION_NAMES)[keyof typeof COLLECTION_NAMES];

// Tài liệu lưu trong collection workspaces
export interface WorkspaceMongoDoc {
  _id: ObjectId;
  schemaVersion: number;
  name: string;
  rootPath: string;
  ignorePatterns: string[];
  tsconfigPath: string | null;
  lastScannedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Tài liệu lưu trong collection lint_rules
export interface LintRuleMongoDoc {
  _id: ObjectId;
  schemaVersion: number;
  workspaceId: ObjectId;
  name: string;
  fromPattern: string;
  toPattern: string;
  severity: RuleSeverity;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Tài liệu metadata lưu trong collection snapshots
export interface SnapshotMongoDoc {
  _id: ObjectId;
  schemaVersion: number;
  workspaceId: ObjectId;
  durationMs: number;
  summary: SnapshotSummary;
  cycles: CircularDependency[];
  violations: RuleViolation[];
  parseErrors: ParseErrorItem[];
  createdAt: Date;
}

// Tài liệu đồ thị tách riêng lưu trong collection snapshot_graphs
export interface SnapshotGraphMongoDoc {
  _id: ObjectId;
  schemaVersion: number;
  snapshotId: ObjectId;
  workspaceId: ObjectId;
  nodes: GraphNode[];
  edges: GraphEdge[];
  createdAt: Date;
}

// Chuyển đổi document workspace từ MongoDB sang kiểu dữ liệu IPC chuẩn
export function toWorkspaceDoc(doc: WorkspaceMongoDoc): WorkspaceDoc {
  return {
    id: doc._id.toHexString(),
    schemaVersion: doc.schemaVersion,
    name: doc.name,
    rootPath: doc.rootPath,
    ignorePatterns: [...doc.ignorePatterns],
    tsconfigPath: doc.tsconfigPath,
    lastScannedAt: doc.lastScannedAt ? doc.lastScannedAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString()
  };
}

// Chuyển đổi document snapshot từ MongoDB sang bản tóm tắt nhẹ cho giao diện
export function toSnapshotListItem(doc: SnapshotMongoDoc): SnapshotListItem {
  return {
    id: doc._id.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    durationMs: doc.durationMs,
    summary: { ...doc.summary },
    createdAt: doc.createdAt.toISOString()
  };
}

// Bộ kiểm tra JSON Schema ở mức collection khi khởi tạo cơ sở dữ liệu
export const COLLECTION_VALIDATORS: Record<CollectionName, Record<string, unknown>> = {
  [COLLECTION_NAMES.WORKSPACES]: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'schemaVersion',
        'name',
        'rootPath',
        'ignorePatterns',
        'tsconfigPath',
        'lastScannedAt',
        'createdAt',
        'updatedAt'
      ],
      properties: {
        schemaVersion: { bsonType: 'number' },
        name: { bsonType: 'string', minLength: 1 },
        rootPath: { bsonType: 'string', minLength: 1 },
        ignorePatterns: {
          bsonType: 'array',
          items: { bsonType: 'string' }
        },
        tsconfigPath: { bsonType: ['string', 'null'] },
        lastScannedAt: { bsonType: ['date', 'null'] },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' }
      }
    }
  },
  [COLLECTION_NAMES.LINT_RULES]: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'schemaVersion',
        'workspaceId',
        'name',
        'fromPattern',
        'toPattern',
        'severity',
        'enabled',
        'createdAt',
        'updatedAt'
      ],
      properties: {
        schemaVersion: { bsonType: 'number' },
        workspaceId: { bsonType: 'objectId' },
        name: { bsonType: 'string', minLength: 1 },
        fromPattern: { bsonType: 'string', minLength: 1 },
        toPattern: { bsonType: 'string', minLength: 1 },
        severity: { enum: ['error', 'warning'] },
        enabled: { bsonType: 'bool' },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' }
      }
    }
  },
  [COLLECTION_NAMES.SNAPSHOTS]: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'schemaVersion',
        'workspaceId',
        'durationMs',
        'summary',
        'cycles',
        'violations',
        'parseErrors',
        'createdAt'
      ],
      properties: {
        schemaVersion: { bsonType: 'number' },
        workspaceId: { bsonType: 'objectId' },
        durationMs: { bsonType: 'number' },
        summary: {
          bsonType: 'object',
          required: ['nodeCount', 'edgeCount', 'cycleCount', 'violationCount', 'parseErrorCount'],
          properties: {
            nodeCount: { bsonType: 'number' },
            edgeCount: { bsonType: 'number' },
            cycleCount: { bsonType: 'number' },
            violationCount: { bsonType: 'number' },
            parseErrorCount: { bsonType: 'number' }
          }
        },
        cycles: { bsonType: 'array' },
        violations: { bsonType: 'array' },
        parseErrors: { bsonType: 'array' },
        createdAt: { bsonType: 'date' }
      }
    }
  },
  [COLLECTION_NAMES.SNAPSHOT_GRAPHS]: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['schemaVersion', 'snapshotId', 'workspaceId', 'nodes', 'edges', 'createdAt'],
      properties: {
        schemaVersion: { bsonType: 'number' },
        snapshotId: { bsonType: 'objectId' },
        workspaceId: { bsonType: 'objectId' },
        nodes: { bsonType: 'array' },
        edges: { bsonType: 'array' },
        createdAt: { bsonType: 'date' }
      }
    }
  }
};
