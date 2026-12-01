import 'dart:io';
import 'package:permission_handler/permission_handler.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

const appUrl = String.fromEnvironment('APP_URL', defaultValue: 'https://7even-host.vercel.app');
void main() { WidgetsFlutterBinding.ensureInitialized(); runApp(const MaterialApp(home: HostShell())); }
class HostShell extends StatefulWidget {
  const HostShell({super.key});
  @override State<HostShell> createState()=>_HostShellState();
}
class _HostShellState extends State<HostShell> {
  late final WebViewController controller;
  bool loading=true;
  String? error;
  @override void initState(){
    super.initState();
    final trusted=Uri.parse(appUrl);
    final PlatformWebViewControllerCreationParams params = WebViewPlatform.instance is WebKitWebViewPlatform
      ? WebKitWebViewControllerCreationParams(allowsInlineMediaPlayback: true, mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{})
      : const PlatformWebViewControllerCreationParams();
    controller=WebViewController.fromPlatformCreationParams(params, onPermissionRequest: Platform.isAndroid ? (request) async {
      try {
        final current=Uri.tryParse(await controller.currentUrl() ?? '');
        if(current==null || current.origin!=trusted.origin || request.types.length!=1 || !request.types.contains(WebViewPermissionResourceType.camera)) { await request.deny(); return; }
        final status=await Permission.camera.request();
        if(mounted && status.isGranted) { await request.grant(); } else { await request.deny(); }
      } catch (_) { await request.deny(); }
    } : null)
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onNavigationRequest:(request){
          final url=Uri.tryParse(request.url);
          if(url!=null && url.scheme=='https' && url.host==trusted.host && url.port==trusted.port)return NavigationDecision.navigate;
          if(mounted)setState(()=>error='This link cannot be opened inside the host app.');
          return NavigationDecision.prevent;
        },
        onPageStarted:(_){if(mounted)setState((){loading=true;error=null;});},
        onPageFinished:(_){if(mounted)setState(()=>loading=false);},
        onWebResourceError:(e){if(mounted && e.isForMainFrame==true)setState((){loading=false;error='Unable to load the app. Check your connection and retry.';});},
      ))
      ..loadRequest(trusted.resolve('/host/login'));
  }
  @override Widget build(BuildContext context)=>WillPopScope(
    onWillPop:()async{if(await controller.canGoBack()){await controller.goBack();return false;}return true;},
    child:Scaffold(body:SafeArea(child:Stack(children:[
      WebViewWidget(controller:controller),
      if(loading)const Center(child:CircularProgressIndicator()),
      if(error!=null)Container(color:Colors.white,alignment:Alignment.center,child:Column(mainAxisSize:MainAxisSize.min,children:[
        Padding(padding:const EdgeInsets.all(24),child:Text(error!,textAlign:TextAlign.center)),
        ElevatedButton(onPressed:(){setState(()=>error=null);controller.reload();},child:const Text('Retry')),
      ])),
    ]))),
  );
}
