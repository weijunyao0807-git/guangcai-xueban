package school.local.keban;

import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Small pure-Java validator for resumable HTTP transfers. */
final class DownloadRange {
    static long total(String header,long requested,long length,long maximum)throws IOException{
        Matcher m=Pattern.compile("bytes ([0-9]+)-([0-9]+)/([0-9]+)").matcher(header==null?"":header);
        if(!m.matches())throw new IOException("range");
        try{
            long start=Long.parseLong(m.group(1)),end=Long.parseLong(m.group(2)),total=Long.parseLong(m.group(3));
            if(start!=requested||start<0||end<start||end>=total||total>maximum||
               (length>=0&&length!=end-start+1))throw new IOException("range");
            return total;
        }catch(NumberFormatException e){throw new IOException("range");}
    }
    static boolean strongETag(String tag){return tag!=null&&tag.length()<=512&&tag.startsWith("\"")&&tag.endsWith("\"");}
    static int percent(long got,long total){return total>0?(int)Math.max(0,Math.min(99,got*100/total)):0;}
}
