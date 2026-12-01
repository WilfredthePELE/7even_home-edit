import {useCallback,useEffect,useRef,useState} from 'react';
import {Property} from '@/lib/data';
import {api} from '@/services/api';
export function useProperties(filters:Record<string,string|number|undefined>={}) {
 const key=JSON.stringify(filters);
 const [properties,setProperties]=useState<Property[]>([]),[loading,setLoading]=useState(true),[loadingMore,setLoadingMore]=useState(false),[error,setError]=useState(''),[cursor,setCursor]=useState<string|null>(null),[revision,setRevision]=useState(0);
 const controller=useRef<AbortController|null>(null),generation=useRef(0),busy=useRef(false);
 useEffect(()=>{const version=++generation.current;controller.current?.abort();const abort=new AbortController();controller.current=abort;busy.current=false;setProperties([]);setCursor(null);setLoading(true);setLoadingMore(false);setError('');
  const timer=setTimeout(()=>{api.getProperties(JSON.parse(key),abort.signal).then(d=>{if(version===generation.current){setProperties(d.properties);setCursor(d.page?.nextCursor||null);}}).catch(e=>{if(!abort.signal.aborted&&version===generation.current)setError(e.message);}).finally(()=>{if(version===generation.current)setLoading(false);});},250);
  return()=>{clearTimeout(timer);abort.abort();};
 },[key,revision]);
 const loadMore=useCallback(async()=>{if(!cursor||busy.current||loading)return;busy.current=true;setLoadingMore(true);setError('');const version=generation.current;try{const d=await api.getProperties({...JSON.parse(key),cursor},controller.current?.signal);if(version===generation.current){setProperties(p=>[...p,...d.properties.filter(n=>!p.some(x=>x.id===n.id))]);setCursor(d.page?.nextCursor||null);}}catch(e){if(version===generation.current&&!controller.current?.signal.aborted)setError(e instanceof Error?e.message:'Could not load more properties');}finally{if(version===generation.current){busy.current=false;setLoadingMore(false);}}},[cursor,key,loading]);
 return {properties,loading,loadingMore,error,hasMore:!!cursor,loadMore,retry:()=>setRevision(v=>v+1)};
}
