package school.local.keban;

import android.content.Context;
import android.util.AtomicFile;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.charset.CodingErrorAction;
import org.json.JSONObject;

/** Academic records only: UTF-8 JSON in the app's no-backup private directory. */
final class AcademicStore implements AcademicRecords.Snapshot {
    private final AtomicFile file;
    AcademicStore(Context context) {
        file=new AtomicFile(new File(context.getNoBackupFilesDir(),"academic.v2.json"));
    }
    private File sibling(String suffix){return new File(file.getBaseFile().getPath()+suffix);}
    @Override public boolean exists(){
        return file.getBaseFile().isFile()||sibling(".bak").isFile();
    }
    private static void validate(String value)throws Exception{
        JSONObject data=new JSONObject(value);
        if(data.optJSONArray("courses")==null||data.optJSONArray("grades")==null||data.optJSONArray("plans")==null)
            throw new IOException("record structure");
    }
    @Override public String load() throws Exception {
        try(FileInputStream in=file.openRead(); ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
            byte[] buffer=new byte[8192]; int count;
            while((count=in.read(buffer))!=-1){
                if(bytes.size()+count>RecordCipher.LIMIT)throw new IOException("oversize");
                bytes.write(buffer,0,count);
            }
            if(bytes.size()==0)throw new IOException("empty snapshot");
            String value=StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(bytes.toByteArray())).toString();
            validate(value);
            return value;
        }
    }
    @Override public void save(String value)throws Exception{
        validate(value);
        byte[] bytes=value.getBytes(StandardCharsets.UTF_8);
        if(bytes.length==0||bytes.length>RecordCipher.LIMIT)throw new IOException("record length");
        FileOutputStream out=file.startWrite();
        try{out.write(bytes);file.finishWrite(out);}
        catch(Exception e){file.failWrite(out);throw e;}
        if(!value.equals(load()))throw new IOException("save verification");
    }
    @Override public void wipe()throws Exception{
        file.delete();
        if(file.getBaseFile().exists()||sibling(".bak").exists()||sibling(".new").exists())
            throw new IOException("file removal");
    }
    static AcademicRecords open(Context context){
        final Vault old=new Vault(context);
        return new AcademicRecords(new AcademicStore(context),new AcademicRecords.Snapshot(){
            public boolean exists(){return old.exists();}
            public String load()throws Exception{return old.load();}
            public void save(String value)throws Exception{throw new IOException("legacy storage is read only");}
            public void wipe()throws Exception{old.wipe();}
        });
    }
}
