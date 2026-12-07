import {ChangeLogChange} from '../enums/change-log-change';
import {EntityType} from '../enums/entity-type';
import {IUserSummary} from './user.model';

export type ChangeLogSnapshot = Record<string, unknown>;

export interface IChangeLog {
    id: number;
    entityType: EntityType;
    entityUuid: string;
    change: ChangeLogChange;
    description: string;
    oldValue: ChangeLogSnapshot | null;
    newValue: ChangeLogSnapshot | null;
    userId: number | null;
    user: IUserSummary | null;
    createdAt: string;
}
