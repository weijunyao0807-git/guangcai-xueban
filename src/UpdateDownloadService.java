package school.local.keban;

import android.app.*;
import android.content.*;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.*;
import java.io.*;
import java.net.*;
import java.util.Arrays;

/** Download is owned by a foreground service, never by an Activity or WebView. */
public final class UpdateDownloadService extends Service {
    static final String PREFS="update_download_v2", START="school.local.keban.DOWNLOAD", PAUSE="school.local.keban.PAUSE_DOWNLOAD";
    static final String CHANNEL="update_download", FILE="update.apk";
    static final int NOTIFY_ID=1089;
    static final long MAX=30L*1024*1024;
    private static final Object TRANSFER_LOCK=new Object();
    static volatile boolean active;
    private volatile boolean pause,destroyed,running;
    private volatile HttpURLConnection connection;
    private final Handler main=new Handler(Looper.getMainLooper());
    private SharedPreferences prefs;
    private String url="";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREFS,Context.MODE_PRIVATE);}
    static File file(Context c){return new File(c.getCacheDir(),FILE);}
    static File part(Context c){return new File(c.getCacheDir(),"update-part.apk");}
    static long installed(Context c){
        try{return c.getPackageManager().getPackageInfo(c.getPackageName(),0).getLongVersionCode();}
        catch(Exception e){return -1;}
    }
    static boolean validUrl(String u){
        return u!=null&&u.matches("https://github\\.com/weijunyao0807-git/guangcai-xueban/releases/download/v[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}/guangcai-xueban-[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}\\.apk")
            &&u.length()<250;
    }
    static void start(Context c,String url){
        if(!validUrl(url))throw new IllegalArgumentException("invalid release URL");
        c.startForegroundService(new Intent(c,UpdateDownloadService.class).setAction(START).putExtra("url",url));
    }
    static void pause(Context c){
        if(active)c.startService(new Intent(c,UpdateDownloadService.class).setAction(PAUSE));
    }
    static void cleanOld(Context c){
        SharedPreferences p=prefs(c);
        if(!active&&p.contains("forVersion")&&p.getLong("forVersion",-1)!=installed(c)){
            part(c).delete();file(c).delete();p.edit().clear().commit();
            c.getSystemService(NotificationManager.class).cancel(NOTIFY_ID);
        }else if(!active&&"pausing".equals(p.getString("state",""))){
            p.edit().putString("state","paused").putString("message","已暂停，可继续下载").commit();
        }
    }
    @Override public void onCreate(){super.onCreate();prefs=prefs(this);active=true;}
    @Override public IBinder onBind(Intent i){return null;}
    @Override public int onStartCommand(Intent i,int flags,int id){
        if(i!=null&&PAUSE.equals(i.getAction())){
            if(running){pause=true;record("pausing",prefs.getInt("progress",0),"正在暂停");disconnect();}
            else stopSelf();
            return START_NOT_STICKY;
        }
        if(running)return START_STICKY;
        String candidate=i==null?prefs.getString("url",""):i.getStringExtra("url");
        if(!validUrl(candidate)||(i==null&&!"downloading".equals(prefs.getString("state","")))||
           (i==null&&prefs.getLong("forVersion",-1)!=installed(this))){stopSelf();return START_NOT_STICKY;}
        url=candidate;pause=false;
        try{startForeground(NOTIFY_ID,notification("downloading",0,"正在后台准备下载安装包"));}
        catch(RuntimeException e){record("error",0,"无法启动后台下载，请返回应用重试");stopSelf();return START_NOT_STICKY;}
        running=true;
        new Thread(()->{
            String state="error",msg="下载失败，请检查网络或存储空间后重试";int progress=0;
            synchronized(TRANSFER_LOCK){
                try{
                    if(!url.equals(prefs.getString("url",""))||prefs.getLong("forVersion",-1)!=installed(this)){
                        part(this).delete();file(this).delete();
                        prefs.edit().clear().putString("url",url).putLong("forVersion",installed(this)).commit();
                    }
                    if(file(this).isFile()&&verified(this,file(this))){state="ready";progress=100;msg="下载完成，点按安装更新";}
                    else{
                        record("downloading",prefs.getInt("progress",0),"正在后台下载");
                        IOException error=null;
                        for(int retry=0;retry<4&&!pause&&!destroyed;retry++){
                            try{transfer();error=null;break;}
                            catch(IOException e){
                                error=e;
                                String reason=e.getMessage();
                                if("sign".equals(reason)||"size".equals(reason)||"range".equals(reason)||"http".equals(reason))break;
                                if(!pause&&!destroyed&&retry<3){
                                    record("downloading",prefs.getInt("progress",0),"网络暂时中断，正在重试");
                                    Thread.sleep(2000L*(retry+1));
                                }
                            }
                        }
                        if(pause||destroyed){state="paused";progress=prefs.getInt("progress",0);msg="已暂停，可继续下载";}
                        else if(error!=null){throw error;}
                        else if(file(this).isFile()&&verified(this,file(this))){state="ready";progress=100;msg="下载完成，点按安装更新";}
                    }
                }catch(Exception e){
                    String reason=e.getMessage();
                    if(pause||destroyed){state="paused";msg="已暂停，可继续下载";}
                    else if("sign".equals(reason)){state="error";msg="安装包签名或版本校验未通过";part(this).delete();file(this).delete();prefs.edit().remove("etag").commit();}
                    else if("size".equals(reason)||"range".equals(reason)){state="error";msg="安装包大小或续传信息异常，请重试";part(this).delete();prefs.edit().remove("etag").commit();}
                    progress=part(this).isFile()?prefs.getInt("progress",0):0;
                }finally{disconnect();}
            }
            final String done=state,detail=msg;final int amount=progress;
            main.post(()->{
                if(destroyed)return;
                running=false;record(done,amount,detail);
                stopForeground(STOP_FOREGROUND_DETACH);stopSelf(id);
            });
        },"keban-apk-download").start();
        return START_STICKY;
    }
    private void disconnect(){HttpURLConnection c=connection;if(c!=null)try{c.disconnect();}catch(Exception ignored){}}
    private HttpURLConnection connect(String address,long from,String etag)throws IOException{
        URL target=new URL(address);
        for(int redirect=0;redirect<6;redirect++){
            String h=target.getHost();
            if(!"https".equals(target.getProtocol())||target.getUserInfo()!=null||
               !(h.equals("github.com")||h.equals("release-assets.githubusercontent.com")||h.equals("objects.githubusercontent.com")||h.equals("github-releases.githubusercontent.com")))
                throw new IOException("http");
            HttpURLConnection c=(HttpURLConnection)target.openConnection();
            connection=c;
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);c.setUseCaches(false);
            c.setRequestProperty("User-Agent","guangcai-xueban");c.setRequestProperty("Accept-Encoding","identity");
            c.setRequestProperty("Accept","application/vnd.android.package-archive, application/octet-stream");
            if(from>0){c.setRequestProperty("Range","bytes="+from+"-");c.setRequestProperty("If-Range",etag);}
            int code;try{code=c.getResponseCode();}catch(IOException e){c.disconnect();throw e;}
            if(code==301||code==302||code==303||code==307||code==308){
                String next=c.getHeaderField("Location");c.disconnect();
                if(next==null)throw new IOException("http");
                target=new URL(target,next);continue;
            }
            return c;
        }
        throw new IOException("http");
    }
    private void transfer()throws IOException{
        File p=part(this),ready=file(this);
        if(pause||destroyed)throw new IOException("paused");
        String etag=prefs.getString("etag","");
        long from=p.isFile()&&DownloadRange.strongETag(etag)?p.length():0;
        if(from>MAX)throw new IOException("size");
        HttpURLConnection c=connect(url,from,etag);
        try{
            int code=c.getResponseCode();long length=c.getContentLengthLong(),total;
            String receivedTag=c.getHeaderField("ETag");
            if(code==416&&from>0){p.delete();prefs.edit().remove("etag").commit();throw new IOException("retry");}
            if(code==206&&from>0){
                if(!etag.equals(receivedTag))throw new IOException("range");
                total=DownloadRange.total(c.getHeaderField("Content-Range"),from,length,MAX);
            }else if(code==200){from=0;total=length;}
            else if(code>=500||code==429)throw new IOException("network");
            else throw new IOException("http");
            if(total>MAX)throw new IOException("size");
            if(from==0&&p.exists()&&!p.delete())throw new IOException("file");
            prefs.edit().putString("etag",DownloadRange.strongETag(receivedTag)?receivedTag:"").commit();
            long got=from;int last=-1;
            try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(p,from>0)){
                byte[] buffer=new byte[16384];int n;
                while((n=in.read(buffer))!=-1){
                    if(pause||destroyed)throw new IOException("paused");
                    got+=n;if(got>MAX||(total>0&&got>total))throw new IOException("size");
                    out.write(buffer,0,n);
                    int percent=DownloadRange.percent(got,total);
                    if(percent!=last){last=percent;record("downloading",percent,"正在后台下载");}
                }
                out.getFD().sync();
            }
            if(pause||destroyed)throw new IOException("paused");
            if(got<200000||(total>0&&got!=total))throw new IOException("network");
            if(!verified(this,p))throw new IOException("sign");
            if(ready.exists()&&!ready.delete())throw new IOException("file");
            if(!p.renameTo(ready))throw new IOException("file");
            prefs.edit().remove("etag").commit();
        }finally{c.disconnect();connection=null;}
    }
    static boolean verified(Context c,File apk){
        try{
            PackageManager pm=c.getPackageManager();int flags=PackageManager.GET_SIGNING_CERTIFICATES;
            PackageInfo a=pm.getPackageArchiveInfo(apk.getAbsolutePath(),flags),b=pm.getPackageInfo(c.getPackageName(),flags);
            if(a==null||!c.getPackageName().equals(a.packageName)||a.getLongVersionCode()<=b.getLongVersionCode()||a.signingInfo==null||b.signingInfo==null)return false;
            android.content.pm.Signature[] first=a.signingInfo.getApkContentsSigners(),second=b.signingInfo.getApkContentsSigners();
            return first!=null&&first.length>0&&second!=null&&Arrays.equals(first,second);
        }catch(Exception e){return false;}
    }
    private void record(String state,int progress,String message){
        if(destroyed)return;
        // Never report downloading after the user has pressed pause.
        if(pause&&"downloading".equals(state))return;
        prefs.edit().putString("state",state).putInt("progress",progress).putString("message",message).commit();
        if(!destroyed&&state.equals(prefs.getString("state","")))try{getSystemService(NotificationManager.class).notify(NOTIFY_ID,notification(state,progress,message));}catch(Exception ignored){}
    }
    private Notification notification(String state,int progress,String message){
        NotificationManager manager=getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL,"广财学伴更新",NotificationManager.IMPORTANCE_LOW));
        Intent launch=new Intent(this,MainActivity.class).putExtra("showUpdateSheet",true).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open=PendingIntent.getActivity(this,89,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n=new Notification.Builder(this,CHANNEL).setSmallIcon(getApplicationInfo().icon)
            .setContentTitle("广财学伴更新").setContentText(message).setContentIntent(open).setOnlyAlertOnce(true)
            .setOngoing("downloading".equals(state)||"pausing".equals(state)).setAutoCancel("ready".equals(state));
        if("downloading".equals(state)){
            PendingIntent p=PendingIntent.getService(this,90,new Intent(this,UpdateDownloadService.class).setAction(PAUSE),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            n.setProgress(100,progress,progress==0).addAction(new Notification.Action.Builder(null,"暂停",p).build());
        }else if("paused".equals(state)||"error".equals(state)){
            PendingIntent p=PendingIntent.getForegroundService(this,91,new Intent(this,UpdateDownloadService.class).setAction(START).putExtra("url",url),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            n.setProgress(100,progress,false).addAction(new Notification.Action.Builder(null,"继续下载",p).build());
        }else if("ready".equals(state)){n.addAction(new Notification.Action.Builder(null,"安装更新",open).build());}
        return n.build();
    }
    @Override public void onTimeout(int startId,int fgsType){
        pause=true;record("paused",prefs.getInt("progress",0),"系统下载时限已到，打开应用继续");disconnect();
        stopForeground(STOP_FOREGROUND_DETACH);stopSelf();
    }
    @Override public void onDestroy(){destroyed=true;active=false;disconnect();super.onDestroy();}
}
