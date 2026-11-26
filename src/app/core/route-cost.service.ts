import { Injectable } from '@angular/core';
import type { Delivery } from '../models/models';
import { loadGoogleMaps, withAbort } from './google-maps';
import { ROUTE_ORIGIN } from './route-estimator';
import { validRoutePoint } from './route-cost';

@Injectable({providedIn:'root'})
export class RouteCostService {
  async calculate(deliveries:Delivery[], includeReturn:boolean, signal:AbortSignal):Promise<number>{
    if(signal.aborted)throw new DOMException('Cálculo cancelado.','AbortError');
    if(!deliveries.length||deliveries.length>99)throw new Error('Selecione uma rota com 1 a 99 entregas.');
    if(deliveries.some(delivery=>!validRoutePoint(delivery)))throw new Error('Há entrega sem ponto válido no mapa. Corrija o destino antes de calcular.');
    const stops=deliveries.map(delivery=>({lat:delivery.lat!,lng:delivery.lng!}));
    if(includeReturn)stops.push({...ROUTE_ORIGIN});
    const maps=await withAbort(loadGoogleMaps(),signal);
    const {Route}=await withAbort(maps.importLibrary('routes') as Promise<any>,signal);
    let origin={...ROUTE_ORIGIN},distance=0;
    for(let offset=0;offset<stops.length;offset+=26){
      if(signal.aborted)throw new DOMException('Cálculo cancelado.','AbortError');
      const batch=stops.slice(offset,offset+26);
      const response=await withAbort(Route.computeRoutes({
        origin,destination:batch[batch.length-1],intermediates:batch.slice(0,-1).map(location=>({location})),
        travelMode:'DRIVING',routingPreference:'TRAFFIC_UNAWARE',optimizeWaypointOrder:false,computeAlternativeRoutes:false,fields:['legs.distanceMeters']
      }) as Promise<any>,signal);
      const legs=response.routes?.[0]?.legs;
      if(!Array.isArray(legs)||legs.length!==batch.length)throw new Error('Resposta de distância incompleta. Tente novamente.');
      for(const leg of legs){
        if(!Number.isFinite(leg.distanceMeters)||leg.distanceMeters<0)throw new Error('Distância inválida recebida do Google Maps.');
        distance+=leg.distanceMeters;
      }
      origin=batch[batch.length-1];
    }
    if(signal.aborted)throw new DOMException('Cálculo cancelado.','AbortError');
    if(!Number.isFinite(distance))throw new Error('Distância inválida recebida do Google Maps.');
    return distance;
  }
}
