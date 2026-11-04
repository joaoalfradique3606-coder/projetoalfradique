export interface CityPoint { x: number; y: number }
export interface CityCar { x: number; y: number; w: number; h: number }
// Car bodies traced against the city image, not the street mask. Reference image is 954×768.
const bodies = [
  [496,64,9,17], [344,95,24,12], [372,95,25,12], [430,109,25,12],
  [530,96,26,12], [562,96,25,12], [594,96,26,12], [617,138,10,23], [629,164,10,22],
  [395,198,25,12], [427,198,25,12], [123,344,10,27], [150,366,25,12],
  [219,354,25,12], [318,354,25,12], [417,354,24,12], [593,365,10,22],
  [668,316,26,12], [835,316,25,12], [871,316,25,12], [907,330,25,12],
  [812,395,26,12], [789,409,23,12], [213,453,25,12], [245,453,25,12],
  [280,453,25,12], [340,453,24,12], [412,530,10,23], [523,498,21,23], [412,674,10,22],
] as const;
export const CITY_CARS: CityCar[] = bodies.map(([x,y,w,h]) => ({ x:x*1402/954, y:y*1122/768, w:w*1402/954, h:h*1122/768 }));
export function carAt(x: number, y: number, padding = 4): CityCar | undefined {
  return CITY_CARS.find(c => Math.abs(x-c.x) < c.w/2+padding && Math.abs(y-c.y) < c.h/2+padding);
}