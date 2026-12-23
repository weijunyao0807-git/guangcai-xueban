package school.local.keban;

import java.util.Set;

/** One school session, one visible browser. Never submit credentials or repeat a query while waiting for its result. */
final class SyncQueue {
    static final String[] STEPS={"progress","curriculum","courses","calendar","grades"};
    static final String[] EXTRA={"exams","certs","alerts","recognition","replacement","notices","messages"};
    static final java.util.List<String> ALL=new java.util.ArrayList<>();
    static {java.util.Collections.addAll(ALL,STEPS);java.util.Collections.addAll(ALL,EXTRA);}
    int optionalIndex;
    static int coreCount(Set<String> collected){
        int count=0;
        for(String step:STEPS)if(collected.contains(step))count++;
        return count;
    }
    boolean optional(){return ALL.indexOf(target)>=STEPS.length;}
    static final String WAIT="wait", DONE="done", MISSING="missing";
    private final int[] visits=new int[STEPS.length];
    private String target="";
    private int polls;
    private boolean submitted;
    private String candidate;
    private long firstSeen;
    void discardTimetable(){candidate=null;firstSeen=0;}
    // The "all weeks" filter can change before the old grid is replaced by the server.
    // Wait for the same normalized data on consecutive reads. observed() bounds retries.
    boolean stableTimetable(String sample,long now){
        if(!"courses".equals(target))return true;
        if(sample==null||!sample.equals(candidate)){
            candidate=sample;firstSeen=now;return false;
        }
        if(now-firstSeen<(submitted?850:380))return false;
        discardTimetable();return true;
    }

    String current(){return target;}
    boolean canSubmit(){return !submitted;}
    // The page may finish by navigation, iframe update, or in-place table update.
    String observed(Set<String> collected,String query){
        if(!query.isEmpty()&&!submitted&&query.equals(target)){
            submitted=true;polls=0;
            return WAIT;
        }
        if(!target.isEmpty()&&!collected.contains(target)&&++polls<=(submitted?11:optional()?1:6))return WAIT;
        return advance(collected);
    }
    String advance(Set<String> collected){
        discardTimetable();
        target="";polls=0;submitted=false;
        // Complete the first pass before one bounded retry of each missing section.
        for(int pass=0;pass<2;pass++)for(int i=0;i<STEPS.length;i++){
            if(visits[i]==pass&&!collected.contains(STEPS[i])){
                visits[i]++;
                target=STEPS[i];
                return target;
            }
        }
        while(optionalIndex<EXTRA.length){
            String step=EXTRA[optionalIndex++];
            if(!collected.contains(step))return target=step;
        }
        return coreCount(collected)==STEPS.length?DONE:MISSING;
    }
    void retryMissing(){
        java.util.Arrays.fill(visits,0);
        target="";polls=0;submitted=false;
    }
}
