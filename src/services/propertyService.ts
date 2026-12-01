import {api} from './api';
export const propertyService={
 getProperties:async()=> (await api.getProperties()).properties,
 getProperty:async(id:string)=> (await api.getProperty(id)).property,
 addProperty:async(data:any)=> (await api.createAdminProperty(data)).property?.id,
 createProperty:async(data:any)=> (await api.createAdminProperty(data)).property?.id,
 updateProperty:async(id:string,data:any)=>api.updateAdminProperty(id,data),
 deleteProperty:async(id:string)=>api.deleteAdminProperty(id),
};
