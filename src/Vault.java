package school.local.keban;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

/** Device-private encrypted snapshot. No passphrase or exportable key in the app. */
final class Vault {
    private static final String PROVIDER="AndroidKeyStore";
    private final AtomicFile record;
    private final String alias;
    Vault(Context context){this(context,"academic.v1","keban.academic.v1");}
    static Vault account(Context context){return new Vault(context,"account.v1","keban.account.v1");}
    // Opt-in auto login: account and password stay in this keystore-encrypted file, never in records or backups.
    static Vault credential(Context context){return new Vault(context,"credential.v1","keban.credential.v1");}
    private Vault(Context context,String file,String keyAlias){
        record=new AtomicFile(new File(context.getNoBackupFilesDir(),file));
        alias=keyAlias;
    }
    boolean exists(){
        File f=record.getBaseFile();
        return f.exists() || new File(f.getPath()+".bak").exists();
    }
    private KeyStore store() throws Exception {
        KeyStore keys=KeyStore.getInstance(PROVIDER);
        keys.load(null);
        return keys;
    }
    private SecretKey key(boolean create) throws Exception {
        KeyStore keys=store();
        if(keys.containsAlias(alias))return (SecretKey)keys.getKey(alias,null);
        if(!create || exists())throw new GeneralSecurityException("key missing");
        KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,PROVIDER);
        KeyGenParameterSpec.Builder spec=new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).setRandomizedEncryptionRequired(true);
        if(android.os.Build.VERSION.SDK_INT>=35)spec.setUnlockedDeviceRequired(true);
        generator.init(spec.build());
        return generator.generateKey();
    }
    String load() throws Exception {
        if(!exists())return "";
        if(record.getBaseFile().length()>RecordCipher.LIMIT+64)throw new IOException("oversize");
        byte[] plain=RecordCipher.open(key(false),record.readFully());
        try{return new String(plain,StandardCharsets.UTF_8);}finally{Arrays.fill(plain,(byte)0);}
    }
    void save(String value) throws Exception {
        byte[] plain=value.getBytes(StandardCharsets.UTF_8);
        byte[] sealed;
        try{sealed=RecordCipher.seal(key(true),plain);}finally{Arrays.fill(plain,(byte)0);}
        FileOutputStream stream=record.startWrite();
        try{
            stream.write(sealed);
            record.finishWrite(stream);
        }catch(Exception e){record.failWrite(stream);throw e;}
        // Verify storage before allowing migration to clear the legacy copy.
        if(!value.equals(load()))throw new IOException("save verification");
    }
    void wipe() throws Exception {
        try{
            KeyStore keys=store();
            if(keys.containsAlias(alias))keys.deleteEntry(alias);
            if(keys.containsAlias(alias))throw new IOException("key removal");
        }finally{
            record.delete();
        }
        if(exists() || new File(record.getBaseFile().getPath()+".new").exists())throw new IOException("file removal");
    }
}
