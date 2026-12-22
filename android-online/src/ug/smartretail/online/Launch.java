package ug.smartretail.online;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.widget.Toast;
import androidx.browser.customtabs.*;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import java.util.Collections;

/** Use the browser's verified origin, permission prompts and session storage. */
public final class Launch extends Activity {
 private final Uri home=Uri.parse("https://smartretail-uganda.vercel.app/");
 private boolean launched,bound;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final CustomTabsServiceConnection connection=new CustomTabsServiceConnection(){
  @Override public void onCustomTabsServiceConnected(ComponentName name,CustomTabsClient client){
   if(launched||isFinishing())return;
   try{
    client.warmup(0);
    CustomTabsSession session=client.newSession(null);
    if(session!=null){
     new TrustedWebActivityIntentBuilder(home).build(session).launchTrustedWebActivity(Launch.this);
     launched=true;finish();return;
    }
   }catch(RuntimeException|LinkageError ignored){}
   fallback();
  }
  @Override public void onServiceDisconnected(ComponentName name){fallback();}
 };
 @Override protected void onCreate(Bundle state){
  super.onCreate(state);
  try{
   String provider=CustomTabsClient.getPackageName(this,Collections.emptyList());
   if(provider!=null)bound=CustomTabsClient.bindCustomTabsService(this,provider,connection);
  }catch(RuntimeException|LinkageError ignored){}
  if(bound)handler.postDelayed(this::fallback,2200);else fallback();
 }
 private void fallback(){
  if(launched||isFinishing()||isDestroyed())return;
  launched=true;
  try{startActivity(new Intent(Intent.ACTION_VIEW,home).addCategory(Intent.CATEGORY_BROWSABLE));}
  catch(ActivityNotFoundException e){Toast.makeText(this,"Install a browser to open Smart Retail Online.",Toast.LENGTH_LONG).show();}
  finish();
 }
 @Override protected void onDestroy(){
  handler.removeCallbacksAndMessages(null);
  if(bound)unbindService(connection);
  super.onDestroy();
 }
}
