package school.local.keban;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** One complete snapshot. The provider generates a fresh IV for each save. */
final class RecordCipher {
    private static final String ALG="AES/GCM/NoPadding";
    private static final byte[] PURPOSE="school.local.keban/academic/v1".getBytes(StandardCharsets.US_ASCII);
    private static final int IV=12, TAG=16;
    static final int LIMIT=2*1024*1024;
    static byte[] seal(SecretKey key,byte[] plain) throws GeneralSecurityException {
        if(plain.length==0 || plain.length>LIMIT)throw new GeneralSecurityException("record length");
        Cipher c=Cipher.getInstance(ALG);
        c.init(Cipher.ENCRYPT_MODE,key);
        byte[] iv=c.getIV();
        if(iv==null || iv.length!=IV)throw new GeneralSecurityException("iv length");
        c.updateAAD(PURPOSE);
        byte[] data=c.doFinal(plain);
        byte[] out=new byte[1+IV+data.length];
        out[0]=1;
        System.arraycopy(iv,0,out,1,IV);
        System.arraycopy(data,0,out,1+IV,data.length);
        return out;
    }
    static byte[] open(SecretKey key,byte[] data) throws GeneralSecurityException {
        if(data.length<=1+IV+TAG || data.length>LIMIT+1+IV+TAG || data[0]!=1)
            throw new GeneralSecurityException("unknown record");
        Cipher c=Cipher.getInstance(ALG);
        c.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(TAG*8,Arrays.copyOfRange(data,1,1+IV)));
        c.updateAAD(PURPOSE);
        return c.doFinal(data,1+IV,data.length-1-IV);
    }
}
