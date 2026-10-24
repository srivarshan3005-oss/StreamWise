import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SearchResponse, PublicConfig } from "@streamwise/shared";
import Constants from "expo-constants";
const API_BASE=(Constants.expoConfig?.extra?.apiBaseUrl as string|undefined)||"http://10.0.2.2:8787";
export async function apiSearch(q:string,type="all",language="all"):Promise<SearchResponse>{const p=new URLSearchParams({q,type,language});const r=await fetch(`${API_BASE}/api/search?${p}`);const data=await r.json() as SearchResponse&{error?:{message?:string}};if(!r.ok)throw new Error(data.error?.message||"Search failed.");return data;}
export async function apiMovie(id:string,region="IN"){const r=await fetch(`${API_BASE}/api/movie/${encodeURIComponent(id)}?region=${encodeURIComponent(region)}`);const data=await r.json() as any;if(!r.ok)throw new Error(data.error?.message||"Movie details unavailable.");return data as {id:string;title:string;originalTitle:string;overview:string|null;poster:string|null;releaseDate:string|null;runtime:number|null;status:string|null;originalLanguage:string|null;genres:string[];voteAverage:number|null;voteCount:number|null;budget:number|null;revenue:number|null;revenueToBudgetRatio:number|null;hitFlopSignal:string;boxOfficeAssessment:string;profitabilityNote:string;theatricalReleaseDates:string[];digitalReleaseDates:string[];watchProvidersUrl:string;watchGroups:Array<{label:string;providers:Array<{id:number;name:string;logo:string|null}>}>;officialVideos:Array<{name:string;url:string;official:boolean}>;detailsUrl:string;bookTicketsUrl:string;attribution:string};}
export async function config():Promise<PublicConfig>{const r=await fetch(`${API_BASE}/api/config`);if(!r.ok)throw new Error("API unavailable");return r.json() as Promise<PublicConfig>;}
export async function getLowData(){return (await AsyncStorage.getItem("lowData"))==="true";}
export async function setLowData(v:boolean){await AsyncStorage.setItem("lowData",String(v));}
export {API_BASE};
