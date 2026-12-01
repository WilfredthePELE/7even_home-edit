import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

const appUrl = String.fromEnvironment('APP_URL', defaultValue: 'https://7even-homes-beta.vercel.app');
void main() { WidgetsFlutterBinding.ensureInitialized(); runApp(const MaterialApp(home: UserShell())); }
class UserShell extends StatefulWidget {
  const UserShell({super.key});
  @override State<UserShell> createState()=>_UserShellState();
}
class _UserShellState extends State<UserShell> {
  late final WebViewController controller;
  bool loading=true;
  String? error;
  @override void initState(){
    super.initState();
    final trusted=Uri.parse(appUrl);
    controller=WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onNavigationRequest:(request){
          final url=Uri.tryParse(request.url);
          if(url!=null && url.scheme=='https' && ((url.host==trusted.host && url.port==trusted.port)||url.host=='checkout.stripe.com'||url.host.endsWith('.stripe.com')))return NavigationDecision.navigate;
          if(mounted)setState(()=>error='This link cannot be opened inside the app.');
          return NavigationDecision.prevent;
        },
        onPageStarted:(_){if(mounted)setState((){loading=true;error=null;});},
        onPageFinished:(_){if(mounted)setState(()=>loading=false);},
        onWebResourceError:(e){if(mounted && e.isForMainFrame==true)setState((){loading=false;error='Unable to load the app. Check your connection and retry.';});},
      ))
      ..loadRequest(trusted.resolve('/'));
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
