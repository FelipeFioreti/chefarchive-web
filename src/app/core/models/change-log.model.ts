import {ChangeLogChange} from '../enums/change-log-change';
import {EntityType} from '../enums/entity-type';

export type ChangeLogSnapshot = Record<string, unknown>;

export interface IChangeLog {
    id: number;
    entityType: EntityType;
    entityUuid: string;
    change: ChangeLogChange;
    description: string;
    oldValue: ChangeLogSnapshot | null;
    newValue: ChangeLogSnapshot | null;
    createdAt: string;
}
