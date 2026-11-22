import {BaseEntity, IBaseEntity} from './base-entity.model';
import {EntityType} from '../enums/entity-type';

export interface IUnit extends IBaseEntity {
    name?: string;
    showAbbreviation?: boolean;
    abbreviation?: string;
}

export class Unit extends BaseEntity implements IUnit {
    static readonly TYPE = EntityType.UNIT;

    constructor(
        id?: number,
        uuid?: string,
        createdAt?: Date,
        updatedAt?: Date,
        deletedAt?: Date | null,
        public name?: string,
        public showAbbreviation?: boolean,
        public abbreviation?: string,
    ) {
        super(id, uuid, createdAt, updatedAt, deletedAt);
    }
}
