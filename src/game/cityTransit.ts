import { findPath, snapToRoad, MAP_W, MAP_H, walkableAt } from './worldMap';
import { CityPoint, carAt } from './cityObstacles';
import { isTunnelHole } from './cityArrival';
import { supabase } from '@/integrations/supabase/client';

export const CITY_SPEED = 84;
export const TAXI_SPEED = CITY_SPEED * 2;
export function taxiFare(from: CityPoint, to: CityPoint, firstRide: boolean): number {
  if (firstRide) return 0;
  return Math.min(50, Math.max(5, Math.ceil(5 + 45 * Math.hypot(to.x-from.x, to.y-from.y)/Math.hypot(MAP_W,MAP_H))));
}
export function collisionMove(p: CityPoint, dx: number, dy: number) {
  const next = { ...p };
  let collision: 'car' | 'wall' | null = null;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
  for (let i = 0; i < steps; i++) {
    const x = next.x + dx / steps, y = next.y + dy / steps;
    if (isTunnelHole(x, y) || isTunnelHole(x, next.y) || isTunnelHole(next.x, y)) {
      collision = 'wall'; break;
    }
    if (carAt(x, y) || carAt(x, next.y) || carAt(next.x, y)) {
      collision = 'car'; break;
    }
    if (walkableAt(x, next.y)) next.x = x;
    else if (dx !== 0) collision = 'wall';
    if (walkableAt(next.x, y)) next.y = y;
    else if (dy !== 0) collision = 'wall';
  }
  return { point: next, collision };
}
export function recoil(p: CityPoint, dx: number, dy: number): CityPoint {
  const length = Math.hypot(dx,dy) || 1;
  let next = { ...p };
  for(let i=0;i<20;i++) {
    const x=next.x-dx/length, y=next.y-dy/length;
    if (isTunnelHole(x, y) || !walkableAt(x,y)) break;
    next={x,y};
  }
  return next;
}
export interface TaxiState { position: CityPoint; origin: CityPoint; path: CityPoint[]; returnPath: CityPoint[]; phase: 'idle'|'outbound'|'returning'; clock: number; direction: 'up'|'down'|'left'|'right' }
export function createTaxi(origin: CityPoint): TaxiState {
  const road = snapToRoad(origin.x,origin.y,40) ?? origin;
  return { position:{...road},origin:{...road},path:[],returnPath:[],phase:'idle',clock:0,direction:'down' };
}
export function taxiRoute(taxi: TaxiState, target: CityPoint) { return findPath(taxi.position,target); }
export function startTaxi(taxi: TaxiState, route: CityPoint[]) {
  taxi.path=route.map(p=>({...p}));
  taxi.returnPath=[...route].reverse().map(p=>({...p}));
  taxi.returnPath.push({...taxi.origin});
  taxi.phase='outbound';
}
export function stepTaxi(taxi: TaxiState, dt: number): 'arrived'|'returned'|null {
  taxi.clock+=dt;
  let distance=TAXI_SPEED*dt;
  while(taxi.path.length && distance>0) {
    const target=taxi.path[0], dx=target.x-taxi.position.x, dy=target.y-taxi.position.y;
    const length=Math.hypot(dx,dy);
    taxi.direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
    if(length<=distance) { taxi.position={...target};taxi.path.shift();distance-=length; }
    else { taxi.position.x+=dx/length*distance;taxi.position.y+=dy/length*distance;distance=0; }
  }
  if(taxi.phase==='outbound' && !taxi.path.length) { taxi.phase='returning';taxi.path=taxi.returnPath;taxi.returnPath=[];return 'arrived'; }
  if(taxi.phase==='returning' && !taxi.path.length) { taxi.phase='idle';taxi.position={...taxi.origin};return 'returned'; }
  return null;
}
export async function loadTaxiStop(): Promise<CityPoint> {
  const {data,error}=await supabase.from('city_settings').select('taxi_x,taxi_y').eq('id','main').maybeSingle();
  if(error) throw error;
  return {x:Number(data?.taxi_x??715),y:Number(data?.taxi_y??155)};
}
export async function saveTaxiStop(point: CityPoint) {
  if(!walkableAt(point.x,point.y)) throw new Error('Escolha uma rua livre.');
  const {error}=await supabase.from('city_settings').upsert({id:'main',taxi_x:point.x,taxi_y:point.y,updated_at:new Date().toISOString()});
  if(error) throw error;
}
