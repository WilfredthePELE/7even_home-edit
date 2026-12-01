import React from 'react';
import {useLocalSearchParams} from 'expo-router';
import SafeWebView from '../../../../packages/shared/src/SafeWebView';
export default function Checkout(){const {id}=useLocalSearchParams();return <SafeWebView path={'/checkout/'+encodeURIComponent(String(id))}/>;}
