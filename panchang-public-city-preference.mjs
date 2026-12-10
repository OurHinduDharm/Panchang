// The daily page uses the same browser preference. Only public city IDs
// cross page boundaries; exact GPS, addresses and free-form results do not.
import {normalizeSavedCityId} from "./annual-tara-pithoragarh-identity.mjs";
import {findTaraPlace,searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {locations} from "./annual-tara-locations.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";

export const publicCityPreferenceKey = "ohdPanchangCityId";

function fromPublicPlace(place, identity, elevationStatus) {
  if (!place || !Number.isFinite(place.latitude) || Math.abs(place.latitude) > 90 ||
      !Number.isFinite(place.longitude) || Math.abs(place.longitude) > 180 ||
      !Number.isFinite(place.elevation) || place.elevation < -500 || place.elevation > 9000) return null;
  return {name: place.name || place.city, city: place.city || place.name, state: place.admin1 || "",
    country: "भारत", countryCode: "in", timeZone: "Asia/Kolkata",
    lat: place.latitude, lon: place.longitude, elevation: place.elevation,
    elevationStatus, ...identity};
}

export async function restorePublicCityId(saved, lookup = findTaraPlace) {
  const value = normalizeSavedCityId(saved);
  if (typeof value !== "string") return null;
  if (value.startsWith("profile:")) {
    const key = value.slice(8);
    return Object.hasOwn(locations, key)
      ? fromPublicPlace(locations[key], {cityProfileKey: key}, "provided") : null;
  }
  if (!/^geonames:[1-9]\d*$/.test(value)) return null;
  const id = value.slice(9);
  const place = await lookup(id);
  return place && String(place.id) === id
    ? fromPublicPlace(place, {cityId: place.id}, "estimated") : null;
}

export async function resolveShareablePublicCity(location, resolve = resolveCityObserver) {
  if (!["IN", "in"].includes(location?.countryCode) || location.observerSource === "gps") return null;
  const matched = await resolve(location);
  if (matched?.cityProfileKey && Object.hasOwn(locations, matched.cityProfileKey)) {
    const key = matched.cityProfileKey;
    return {id: "profile:" + key, location: fromPublicPlace(locations[key], {cityProfileKey: key}, "provided")};
  }
  if (!Number.isSafeInteger(matched?.cityId) || matched.cityId <= 0) return null;
  return {id: "geonames:" + matched.cityId, location: matched};
}

// Future city-specific festival dates require an observer with sourced
// height. Offer the existing public city centres before free-form map
// results, which can be the district centroid rather than the city.
export async function searchPublicFestivalCities(query, lookup=searchTaraPlaces){
  const places=await lookup(query);
  return (await Promise.all(places.filter(place=>Number.isSafeInteger(place?.id)&&place.id>0)
    .map(async place=>{
      const id=normalizeSavedCityId("geonames:"+place.id);
      const location=await restorePublicCityId(id,async()=>place);
      return location?{id,location}:null;
    }))).filter(Boolean);
}
