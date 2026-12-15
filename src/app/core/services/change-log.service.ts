import {HttpClient, HttpResponse} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';
import {Observable} from 'rxjs';

import {environment} from '../../../environments/environment';
import {createRequestOption} from '../../shared/utils/request-util';
import {EntityType} from '../enums/entity-type';
import {IChangeLog} from '../models/change-log.model';

@Injectable({providedIn: 'root'})
export class ChangeLogService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/changelog`;

    getByEntity(entityType: EntityType, entityUuid: string, page: number, size: number): Observable<HttpResponse<IChangeLog[]>> {
        return this.http.get<IChangeLog[]>(this.baseUrl, {
            params: createRequestOption({entityType, entityUuid, page, size}),
            observe: 'response'
        });
    }
}
