package school.local.keban;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

/** Serves only the downloaded update APK to the system installer through a temporary read grant. */
public final class UpdateProvider extends ContentProvider{
    static Uri uri(Context context){return Uri.parse("content://"+context.getPackageName()+".update/update.apk");}
    @Override public boolean onCreate(){return true;}
    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] selectionArgs,String sortOrder){return null;}
    @Override public String getType(Uri uri){return valid(uri)?"application/vnd.android.package-archive":null;}
    @Override public Uri insert(Uri uri,ContentValues values){return null;}
    @Override public int delete(Uri uri,String selection,String[] selectionArgs){return 0;}
    @Override public int update(Uri uri,ContentValues values,String selection,String[] selectionArgs){return 0;}
    private boolean valid(Uri uri){
        Context context=getContext();
        return context!=null&&uri!=null&&(context.getPackageName()+".update").equals(uri.getAuthority())&&"update.apk".equals(uri.getLastPathSegment());
    }
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
        // The authority and single fixed file are hardcoded; no caller-supplied path is ever opened.
        if(!valid(uri)||(mode!=null&&(mode.contains("w")||mode.contains("t"))))throw new FileNotFoundException("denied");
        File file=new File(getContext().getCacheDir(),"update.apk");
        if(!file.isFile()||file.length()<=0)throw new FileNotFoundException("missing");
        return ParcelFileDescriptor.open(file,ParcelFileDescriptor.MODE_READ_ONLY);
    }
}
