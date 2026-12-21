package ug.smartretail;
import android.app.Dialog;
import android.graphics.*;
import android.hardware.Camera;
import android.view.*;
import android.widget.*;
import java.io.ByteArrayOutputStream;
import java.util.UUID;

// Capture directly to memory, never via the gallery or a third-party camera.
@SuppressWarnings("deprecation")
final class CameraSheet extends Dialog implements SurfaceHolder.Callback{
 interface Result{void done(String id);}
 private final Main main;
 private final Result result;
 private Camera cam;
 private int rotate;
 private final Button snap;
 CameraSheet(Main m,Result cb){
  super(m,android.R.style.Theme_Material_NoActionBar_Fullscreen);main=m;result=cb;
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  LinearLayout layout=new LinearLayout(m);layout.setOrientation(LinearLayout.VERTICAL);
  SurfaceView view=new SurfaceView(m);view.getHolder().addCallback(this);
  layout.addView(view,new LinearLayout.LayoutParams(-1,0,1));
  snap=new Button(m);snap.setText("Take product photo");snap.setEnabled(false);
  snap.setOnClickListener(v->{
   snap.setEnabled(false);
   try{cam.takePicture(null,null,(data,c)->write(data));}catch(Exception e){failed();}
  });
  layout.addView(snap);setContentView(layout);
 }
 private void failed(){dismiss();result.done("");}
 public void surfaceCreated(SurfaceHolder holder){
  try{
   int id=0;Camera.CameraInfo info=new Camera.CameraInfo();
   for(int i=0;i<Camera.getNumberOfCameras();i++){Camera.getCameraInfo(i,info);id=i;if(info.facing==Camera.CameraInfo.CAMERA_FACING_BACK)break;}
   cam=Camera.open(id);
   Camera.Parameters p=cam.getParameters();Camera.Size best=null;
   for(Camera.Size size:p.getSupportedPictureSizes())if(best==null||Math.abs(size.width-1280)<Math.abs(best.width-1280))best=size;
   if(best!=null)p.setPictureSize(best.width,best.height);
   if(p.getSupportedFocusModes().contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE))p.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
   cam.setParameters(p);
   int screen=main.getWindowManager().getDefaultDisplay().getRotation()*90;
   rotate=(info.orientation-screen+360)%360;
   if(info.facing==Camera.CameraInfo.CAMERA_FACING_FRONT)rotate=(360-(info.orientation+screen)%360)%360;
   cam.setDisplayOrientation(rotate);cam.setPreviewDisplay(holder);cam.startPreview();snap.setEnabled(true);
  }catch(Exception e){failed();}
 }
 public void surfaceChanged(SurfaceHolder h,int format,int w,int height){}
 public void surfaceDestroyed(SurfaceHolder h){if(cam!=null){cam.release();cam=null;}}
 private void write(byte[] data){
  try{
   Bitmap b=BitmapFactory.decodeByteArray(data,0,data.length);
   Matrix mat=new Matrix();float scale=Math.min(1f,720f/Math.max(b.getWidth(),b.getHeight()));
   mat.setScale(scale,scale);mat.postRotate(rotate);
   Bitmap img=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),mat,true);
   ByteArrayOutputStream out=new ByteArrayOutputStream();img.compress(Bitmap.CompressFormat.JPEG,80,out);
   String id="pic-"+UUID.randomUUID();main.saveImage(id,out.toByteArray());dismiss();result.done(id);
  }catch(Exception e){failed();}
 }
}
