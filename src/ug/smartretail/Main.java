package ug.smartretail;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.util.Base64;
import java.io.*;
import java.security.*;
import org.json.*;
import static java.nio.charset.StandardCharsets.UTF_8;

public final class Main extends Activity {
 private WebView web;
 private Vault vault;
 private SharedPreferences prefs;
 private volatile boolean unlocked;
 private CameraSheet camera;
 private final String pinId="passcode";
 private static byte[] bytes(InputStream input)throws IOException{
  try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);return out.toByteArray();
  }
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  vault=new Vault(this);prefs=Reminder.prefs(this);Reminder.channels(this);
  web=new WebView(this);setContentView(web);
  if(Build.VERSION.SDK_INT>=35){
   getWindow().getDecorView().setOnApplyWindowInsetsListener((view,ins)->{
    android.graphics.Insets i=ins.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    view.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
   });
  }
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setAllowContentAccess(false);s.setAllowFileAccess(false);s.setBlockNetworkLoads(true);s.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
  });
  web.addJavascriptInterface(new Bridge(),"Retail");
  try{web.loadDataWithBaseURL("https://smartretail.invalid/",new String(bytes(getAssets().open("index.html")),UTF_8),"text/html","UTF-8",null);}
  catch(Exception e){Toast.makeText(this,"Failed to load Smart Retail",Toast.LENGTH_LONG).show();finish();}
 }
 public void onStop(){
  unlocked=false;
  if(camera!=null)camera.dismiss();
  if(web!=null){web.setVisibility(View.INVISIBLE);web.evaluateJavascript("if(typeof gate==='function')gate(!Retail.exists())",null);}
  super.onStop();
 }
 public void onRestart(){super.onRestart();web.setVisibility(View.VISIBLE);}
 public void onBackPressed(){web.evaluateJavascript("back()",null);}
 public void onDestroy(){if(web!=null)web.destroy();super.onDestroy();}
 private void capture(){
  if(!unlocked||isFinishing())return;
  if(checkSelfPermission(android.Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
   requestPermissions(new String[]{android.Manifest.permission.CAMERA},5);return;
  }
  camera=new CameraSheet(this,id->web.evaluateJavascript("captured('"+id+"')",null));camera.show();
 }
 public void onRequestPermissionsResult(int code,String[] names,int[] result){
  super.onRequestPermissionsResult(code,names,result);
  if(code==5){
   if(result.length>0&&result[0]==PackageManager.PERMISSION_GRANTED)capture();
   else web.evaluateJavascript("captured('')",null);
  }
 }
 void saveImage(String id,byte[] data)throws Exception{if(unlocked)vault.put(id,data);else throw new IOException();}
 private boolean write(String data){
  try{
   JSONObject db=new JSONObject(data);
   db.getJSONArray("products");db.getJSONArray("days");
   vault.put("ledger",data.getBytes(UTF_8));
   try{Reminder.sync(this,db);}catch(Exception e){runOnUiThread(()->Toast.makeText(this,"Saved, but could not schedule alerts",Toast.LENGTH_LONG).show());}
   return true;
  }catch(Exception e){return false;}
 }
 public final class Bridge{
  @JavascriptInterface public boolean exists(){return vault.exists();}
  @JavascriptInterface public boolean create(String pin,String data){
   if(exists()||!pin.matches("[0-9]{5}"))return false;
   try{
    vault.put(pinId,MessageDigest.getInstance("SHA-256").digest(pin.getBytes(UTF_8)));
    unlocked=write(data);return unlocked;
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public String open(String pin){
   long now=System.currentTimeMillis(),wait=prefs.getLong("until",0)-now;
   if(wait>0)return "Try again in "+(1+wait/1000)+" seconds.";
   try{
    if(!MessageDigest.isEqual(vault.read(pinId),MessageDigest.getInstance("SHA-256").digest(pin.getBytes(UTF_8)))){
     int count=prefs.getInt("tries",0)+1;
     long delay=count<5?0:Math.min(3600000L,30000L<<Math.min(7,count-5));
     prefs.edit().putInt("tries",count).putLong("until",now+delay).commit();
     return delay>0?"Incorrect passcode. Wait "+delay/1000+" seconds.":"Incorrect passcode.";
    }
    prefs.edit().remove("tries").remove("until").commit();
    String data=new String(vault.read("ledger"),UTF_8);
    unlocked=true;return data;
   }catch(Exception e){return "Unable to open the device records.";}
  }
  @JavascriptInterface public boolean save(String data){return unlocked&&write(data);}
  @JavascriptInterface public void lock(){unlocked=false;}
  @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
  @JavascriptInterface public void camera(){if(unlocked)runOnUiThread(()->capture());}
  @JavascriptInterface public String photo(String id){
   if(!unlocked||!id.matches("pic-[0-9a-f-]{36}"))return "";
   try{return "data:image/jpeg;base64,"+Base64.encodeToString(vault.read(id),Base64.NO_WRAP);}catch(Exception e){return "";}
  }
  @JavascriptInterface public void requestAlerts(){
   if(!unlocked)return;
   runOnUiThread(()->{
    if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED)
     requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},9);
    else Toast.makeText(Main.this,getSystemService(NotificationManager.class).areNotificationsEnabled()?"Notifications enabled":"Allow notifications in Android settings",Toast.LENGTH_LONG).show();
   });
  }
 }
}
