package ug.smartretail;
import android.app.*;
import android.content.*;
import java.time.*;
import org.json.*;

public final class Reminder extends BroadcastReceiver {
 static final String SALES="You Have missed todays sale";
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("status",0);}
 static void sync(Context c,JSONObject db)throws Exception{
  JSONArray days=db.getJSONArray("days"),products=db.getJSONArray("products");
  String latest=days.length()>0?days.getJSONObject(0).getString("date"):"";
  String earliest="";
  boolean low=false;
  for(int i=0;i<products.length();i++){
   JSONObject p=products.getJSONObject(i);
   String e=p.optString("expiry","");
   if(p.getInt("qty")>0&&!e.isEmpty()&&(earliest.isEmpty()||e.compareTo(earliest)<0))earliest=e;
   low|=p.getInt("qty")<=p.getInt("low");
  }
  prefs(c).edit().putString("latest",latest).putBoolean("on",db.getBoolean("remind")).putInt("hour",db.getInt("hour")).putBoolean("low",low).putString("expiry",earliest).putBoolean("set",true).commit();
  if(latest.equals(LocalDate.now().toString())||!db.getBoolean("remind"))c.getSystemService(NotificationManager.class).cancel(1);
  schedule(c);
 }
 private static void schedule(Context c){
  SharedPreferences p=prefs(c);
  if(!p.getBoolean("set",false))return;
  AlarmManager am=c.getSystemService(AlarmManager.class);
  PendingIntent pi=PendingIntent.getBroadcast(c,0,new Intent(c,Reminder.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  ZonedDateTime now=ZonedDateTime.now(),target=now.plusDays(1).toLocalDate().atTime(9,0).atZone(now.getZone());
  int first=p.getInt("hour",19);
  for(int hour=9;hour<=22;hour++){
   if(hour!=9&&(!p.getBoolean("on",true)||hour<first||hour>=first+4||now.toLocalDate().toString().equals(p.getString("latest",""))))continue;
   ZonedDateTime next=now.toLocalDate().atTime(hour,0).atZone(now.getZone());
   if(next.isAfter(now)){target=next;break;}
  }
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,target.toInstant().toEpochMilli(),pi);
 }
 static void channels(Context c){
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel("sales","Daily sales",NotificationManager.IMPORTANCE_DEFAULT));
  nm.createNotificationChannel(new NotificationChannel("stock","Shelf alerts",NotificationManager.IMPORTANCE_DEFAULT));
 }
 public void onReceive(Context c,Intent intent){
  schedule(c);
  if(intent.getAction()!=null)return;
  SharedPreferences p=prefs(c);
  LocalDate today=LocalDate.now();int hour=LocalTime.now().getHour(),first=p.getInt("hour",19);
  boolean sales=p.getBoolean("on",true)&&hour>=first&&hour<first+4&&hour<=22&&!today.toString().equals(p.getString("latest",""));
  String e=p.getString("expiry","");
  boolean stock=hour>=9&&hour<first&&(p.getBoolean("low",false)||(!e.isEmpty()&&e.compareTo(today.plusDays(3).toString())<=0));
  if(!sales&&!stock)return;
  String slot=today.toString()+"-"+hour;
  if(slot.equals(p.getString("sent","")))return;
  channels(c);
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  if(!nm.areNotificationsEnabled())return;
  PendingIntent tap=PendingIntent.getActivity(c,1,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
  Notification n=new Notification.Builder(c,sales?"sales":"stock").setSmallIcon(R.drawable.notify)
   .setContentTitle("Smart Retail Uganda").setContentText(sales?SALES:"Review low stock and expiry dates on My Shelves.")
   .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(tap).build();
  try{nm.notify(sales?1:2,n);p.edit().putString("sent",slot).apply();}catch(SecurityException ignored){}
 }
}
