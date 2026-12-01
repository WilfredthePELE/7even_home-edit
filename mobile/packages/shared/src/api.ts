import AsyncStorage from '@react-native-async-storage/async-storage';
import {config} from './config';
import type {Property,Booking,User} from './types';
export async function fetchAPI(endpoint:string,options:RequestInit={}){
 const token=await AsyncStorage.getItem('7even_token');
 const res=await fetch(config.apiUrl.replace(/\/$/,'')+'/api'+endpoint,{signal:AbortSignal.timeout(20000),...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers}});
 const data=await res.json().catch(()=>({error:'Invalid server response'}));
 if(!res.ok)throw new Error(data.error||'Request failed');return data;
}
const array=(v:any)=>{if(Array.isArray(v))return v;try{const a=JSON.parse(v||'[]');return Array.isArray(a)?a:[];}catch{return [];}};
const property=(p:any):Property=>({...p,images:array(p.images),amenities:array(p.amenities),highlights:array(p.highlights),hostName:p.host_name,hostAvatar:p.host_avatar,createdBy:p.created_by,location:{lat:Number(p.lat),lng:Number(p.lng)}});
const booking=(b:any):Booking=>({...b,propertyId:b.property_id||b.propertyId,property:property(b.properties||b.property||{id:b.propertyId,title:b.propertyTitle,images:b.propertyImages,neighborhood:b.propertyNeighborhood}),checkIn:b.check_in_date||b.checkInDate,checkOut:b.check_out_date||b.checkOutDate,totalPrice:Number(b.total_amount??b.totalAmount??0),createdAt:b.created_at||b.createdAt,paymentMethod:b.payment_method||b.paymentMethod});
const user=(u:any):User=>({id:u.id,email:u.email,fullName:u.full_name,role:u.role==='user'?'guest':u.role,avatar:u.avatar_url,phone:u.phone});
async function authenticate(path:string,body:any){const result=await fetchAPI(path,{method:'POST',body:JSON.stringify(body)});await AsyncStorage.setItem('7even_token',result.token);return result;}
export const api={
 uploadImage:async(uri:string)=>{const image=await (await fetch(uri)).blob();if(image.size>4*1024*1024)throw new Error('Choose an image smaller than 4 MB');const token=await AsyncStorage.getItem('7even_token');const response=await fetch(config.apiUrl.replace(/\/$/,'')+'/api/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':image.type||'image/jpeg'},body:image});const result=await response.json();if(!response.ok)throw new Error(result.error||'Upload failed');return result.url;},
 getProperties:async():Promise<Property[]> => (await fetchAPI('/properties')).properties.map(property),
 getProperty:async(id:string):Promise<Property> => property((await fetchAPI('/properties/'+encodeURIComponent(id))).property),
 searchProperties:async(filters:any):Promise<Property[]>=>{
  let p=await api.getProperties();
  if(filters.query)p=p.filter(x=>(x.title+' '+x.neighborhood).toLowerCase().includes(filters.query.toLowerCase()));
  if(filters.neighborhood)p=p.filter(x=>x.neighborhood===filters.neighborhood);
  if(filters.type)p=p.filter(x=>x.type===filters.type);
  if(filters.beds)p=p.filter(x=>x.beds>=filters.beds);
  if(filters.minPrice)p=p.filter(x=>x.price>=filters.minPrice);
  if(filters.maxPrice)p=p.filter(x=>x.price<=filters.maxPrice);
  if(filters.baths)p=p.filter(x=>x.baths>=filters.baths);
  if(filters.sortBy==='price_asc')p.sort((a,b)=>a.price-b.price);
  if(filters.sortBy==='price_desc')p.sort((a,b)=>b.price-a.price);
  if(filters.sortBy==='rating')p.sort((a,b)=>b.rating-a.rating);
  return p;
 },
 createProperty:async(p:Partial<Property>):Promise<Property>=>property((await fetchAPI('/host/properties',{method:'POST',body:JSON.stringify({...p,lat:p.location?.lat,lng:p.location?.lng,location:'Port Harcourt, NG'})})).property),
 updateProperty:async(id:string,p:Partial<Property>):Promise<Property>=>property((await fetchAPI('/host/properties/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify({...p,lat:p.location?.lat,lng:p.location?.lng,location:'Port Harcourt, NG'})})).property),
 submitForReview:async(id:string):Promise<void>=>{await fetchAPI('/host/properties/'+encodeURIComponent(id)+'/submit',{method:'POST'});},
 getBookings:async():Promise<Booking[]> =>(await fetchAPI('/bookings')).bookings.map(booking),
 signIn:(email:string,password:string)=>authenticate('/auth/login',{email,password}),
 signUp:(email:string,password:string,fullName:string)=>authenticate('/auth/register',{email,password,full_name:fullName}),
 signOut:async()=>{await AsyncStorage.removeItem('7even_token');},
 getCurrentUser:async():Promise<User|null>=>{if(!await AsyncStorage.getItem('7even_token'))return null;return user((await fetchAPI('/auth/me')).user);},
 getHostProperties:async():Promise<Property[]> =>(await fetchAPI('/host/properties')).properties.map(property),
 getHostBookings:async():Promise<Booking[]> =>(await fetchAPI('/host/bookings')).bookings.map(booking),
 approveProperty:async(id:string):Promise<void>=>{await fetchAPI('/admin/reviews/'+encodeURIComponent(id)+'/approve',{method:'PUT',body:'{}'});},
 getTourScenes:async(id:string):Promise<any[]> =>(await fetchAPI('/tours/'+encodeURIComponent(id))).scenes,
 addTourScene:async(scene:any)=> (await fetchAPI('/tours',{method:'POST',body:JSON.stringify({propertyId:scene.property_id,roomName:scene.room_name,imageUrl:scene.image_url})})).scene,
 deleteTourScene:async(id:string):Promise<void>=>{await fetchAPI('/tours/scene/'+encodeURIComponent(id),{method:'DELETE'});},
 getAdminProperties:async():Promise<Property[]> =>(await fetchAPI('/admin/properties')).properties.map(property),
 getAdminBookings:async():Promise<Booking[]> =>(await fetchAPI('/admin/bookings')).bookings.map(booking),
};
