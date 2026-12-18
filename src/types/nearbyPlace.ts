export type NearbyPlaceCategory =
  | "Attractions"
  | "Hotels"
  | "Restaurants"
  | "Cafes"
  | "Parks"
  | "Museums";

export type NearbyPlace = {
  id: string;
  osmId: number;
  osmType: "node" | "way" | "relation";
  name: string;
  category: NearbyPlaceCategory;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  address?: string;
  description?: string;
  website?: string;
  phone?: string;
  openingHours?: string;
};
