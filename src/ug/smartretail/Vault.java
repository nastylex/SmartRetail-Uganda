package ug.smartretail;
import android.content.Context;
import android.security.keystore.*;
import android.util.AtomicFile;
import java.io.*;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import static java.nio.charset.StandardCharsets.UTF_8;

final class Vault {
 private final Context ctx;
 Vault(Context c){ctx=c;}
 private AtomicFile file(String id){return new AtomicFile(new File(ctx.getNoBackupFilesDir(),id));}
 boolean exists(){File base=file("ledger").getBaseFile();return base.exists()||new File(base.getPath()+".bak").exists();}
 private SecretKey key(boolean create)throws Exception{
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  SecretKey k=(SecretKey)ks.getKey("RetailLocal",null);
  if(k!=null)return k;
  if(!create||exists())throw new IOException();
  KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
  gen.init(new KeyGenParameterSpec.Builder("RetailLocal",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
   .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
  return gen.generateKey();
 }
 void put(String id,byte[] plain)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,key(true));c.updateAAD(id.getBytes(UTF_8));
  byte[] cipher=c.doFinal(plain);
  AtomicFile f=file(id);FileOutputStream out=f.startWrite();
  try{out.write(c.getIV());out.write(cipher);f.finishWrite(out);}
  catch(IOException e){f.failWrite(out);throw e;}
 }
 byte[] read(String id)throws Exception{
  byte[] in=file(id).readFully();
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Arrays.copyOf(in,12)));
  c.updateAAD(id.getBytes(UTF_8));return c.doFinal(in,12,in.length-12);
 }
}
