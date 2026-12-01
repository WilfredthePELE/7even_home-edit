import {Component,type ReactNode} from 'react';
export default class RouteBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<main role="alert" className="min-h-screen flex flex-col items-center justify-center gap-5 p-8 text-center"><h1 className="text-2xl font-semibold">This page couldn’t open.</h1><p className="text-slate-600">Check your connection and reload to try again.</p><button className="bg-primary text-white rounded-xl px-6 py-3" onClick={()=>location.reload()}>Reload page</button></main>:this.props.children;}
}
