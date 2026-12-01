import {useLocalSearchParams} from 'expo-router';
import SafeWebView from '../../../../packages/shared/src/SafeWebView';
export default function HostTourScreen(){const {id}=useLocalSearchParams<{id:string}>();return <SafeWebView camera path={'/host/properties/'+encodeURIComponent(String(id))+'/tour'}/>;}
