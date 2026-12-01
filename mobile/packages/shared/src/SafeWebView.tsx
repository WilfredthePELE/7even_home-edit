import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Button,BackHandler,Linking,ActivityIndicator,PermissionsAndroid,Platform} from 'react-native';
import {WebView} from 'react-native-webview';
import {config} from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {fetchAPI} from './api';
// Share the current app session only with the configured first-party HTTPS origin.
export default function SafeWebView({path='/',camera=false}:{path?:string;camera?:boolean}){
 const view=useRef<WebView>(null),canBack=useRef(false);const [error,setError]=useState('');
 const [cameraReady,setCameraReady]=useState(!camera||Platform.OS!=='android');
 useEffect(()=>{let active=true;if(camera&&Platform.OS==='android')PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then(()=>{if(active)setCameraReady(true);}).catch(()=>{if(active)setCameraReady(true);});return()=>{active=false;};},[camera]);
 const [sessionScript,setSessionScript]=useState<string|null>(null);
 const base=new URL(config.apiUrl);const target=new URL(path.startsWith('/')&&!path.startsWith('//')?path:'/',base);
 useEffect(()=>{let active=true;(async()=>{const token=await AsyncStorage.getItem('7even_token');const data=token?await fetchAPI('/auth/me'):null;if(active)setSessionScript(token&&data?'if(location.origin==='+JSON.stringify(base.origin)+'){localStorage.setItem("7even_token",'+JSON.stringify(token)+');localStorage.setItem("7even_user",'+JSON.stringify(JSON.stringify(data.user))+');}true;':'if(location.origin==='+JSON.stringify(base.origin)+'){localStorage.removeItem("7even_token");localStorage.removeItem("7even_user");}true;');})().catch(()=>{if(active)setSessionScript('true;');});return()=>{active=false;};},[]);
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(canBack.current){view.current?.goBack();return true;}return false;});return()=>sub.remove();},[]);
 const allow=(raw:string)=>{try{const u=new URL(raw);if(u.protocol==='https:'&&(u.origin===base.origin||u.hostname==='checkout.stripe.com'||u.hostname.endsWith('.stripe.com')))return true;if(['https:','mailto:','tel:'].includes(u.protocol))void Linking.openURL(raw).catch(()=>setError('Unable to open this link.'));return false;}catch{return false;}};
 if(sessionScript===null||!cameraReady)return <ActivityIndicator/>;
 return <View style={{flex:1,backgroundColor:'#fff'}}>{error?<View style={{padding:24}}><Text>{error}</Text><Button title="Retry" onPress={()=>{setError('');view.current?.reload();}}/></View>:<WebView
  ref={view} injectedJavaScriptBeforeContentLoaded={sessionScript} injectedJavaScriptBeforeContentLoadedForMainFrameOnly source={{uri:target.href}} javaScriptEnabled domStorageEnabled sharedCookiesEnabled thirdPartyCookiesEnabled
  originWhitelist={['https://*']} mixedContentMode="never" allowFileAccess={false} allowUniversalAccessFromFileURLs={false}
  allowsInlineMediaPlayback mediaCapturePermissionGrantType="prompt"
  startInLoadingState renderLoading={()=><ActivityIndicator/>}
  onLoadEnd={()=>setSessionScript('true;')}
  onNavigationStateChange={state=>{canBack.current=state.canGoBack;}}
  onShouldStartLoadWithRequest={request=>allow(request.url)}
  onOpenWindow={({nativeEvent})=>{if(allow(nativeEvent.targetUrl))view.current?.injectJavaScript('window.location.assign('+JSON.stringify(nativeEvent.targetUrl)+');true;');}}
  onError={()=>setError('Unable to load the app. Check your connection and retry.')}
  onHttpError={({nativeEvent})=>{if(nativeEvent.statusCode>=500)setError('The service is unavailable. Please retry.');}}
 />}</View>;
}
