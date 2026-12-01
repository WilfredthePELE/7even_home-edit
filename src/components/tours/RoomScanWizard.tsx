import PanoScanner from './PanoScanner';
import {api} from '@/services/api';
export default function RoomScanWizard({propertyId,onClose,onAdded}:{propertyId:string;onClose:()=>void;onAdded?:(scene:any)=>void}){
 return <PanoScanner propertyId={propertyId} onClose={onClose} onCapture={async(imageUrl,roomName)=>{const data=await api.createTourScene({propertyId,roomName,imageUrl});onAdded?.(data.scene);}}/>;
}
