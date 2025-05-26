import { Attraction } from '@/services/attractionApi';
import { RouteData } from '@/constants/AppData';

export type CombinedRouteItem = 
  | (RouteData & { isAttraction: false })
  | (Attraction & { isAttraction: true });

export interface FeaturedItemProps {
  item: CombinedRouteItem;
  isAttraction: boolean;
}